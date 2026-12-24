import { createHmac, createPublicKey, createVerify, randomUUID, timingSafeEqual } from 'node:crypto';
import { getContext, type Config } from '@netlify/server';
import { getStore } from '@netlify/blobs';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { cases } from '../../db/schema.js';
import { analyze, analyzePostResponse, generateAlternateLetter } from './analysis.mjs';
import { makeLetter } from './letter.mjs';
import { CATALOGO_PROCESOS, SECCIONALES_DIAN, computeProcedibilidad } from './procedibilidad.mjs';
import { makeProcedibilidadPdf } from './procedibilidad-pdf.mjs';
import { deadlines, defaultRecord, letterReviewIssue, populateCase, recordUpdate } from './rules.mjs';

export const config: Config = { path: '/api/*' };

const pdfLimit = 8 * 1024 * 1024;
const sessionCookieName = 'lexaduana_session';
const sessionMaxAgeSeconds = 60 * 60 * 24 * 60;
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const pdfStore = () => getStore({ name: 'customs-case-documents', consistency: 'strong' });
const pdfPrefix = (id: string) => `${getContext().deploy.context === 'production' ? '' : 'nonproduction/'}${id}/`;
const clientKey = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ');
const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

const allowedEmail = () => (process.env.ALLOWED_EMAIL || 'bs.trade@cextacbusinessgroup.com').trim().toLowerCase();
const googleClientId = () => (process.env.GOOGLE_CLIENT_ID || '').trim();
const authSecret = () => (process.env.AUTH_SECRET || '').trim();

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return Response.json(data, { status, headers: { ...headers, ...extraHeaders } });
}

function signToken(payloadObj: { email: string; exp: number }) {
  const secret = authSecret();
  if (secret.length < 16) throw new ApiError(500, 'Falta configurar AUTH_SECRET (mínimo 16 caracteres) en Netlify.');
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySession(req: Request): string | null {
  const secret = authSecret();
  if (secret.length < 16) return null;
  const cookieHeader = req.headers.get('cookie') ?? '';
  const match = cookieHeader.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${sessionCookieName}=`));
  if (!match) return null;
  const token = match.slice(sessionCookieName.length + 1);
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof parsed?.email !== 'string' || typeof parsed?.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    if (parsed.email.toLowerCase() !== allowedEmail()) return null;
    return parsed.email.toLowerCase();
  } catch {
    return null;
  }
}

let cachedGoogleCerts: { keys: Array<Record<string, string>>; expiresAt: number } | null = null;

async function verifyGoogleIdToken(credential: string, expectedClientId: string) {
  const parts = credential.split('.');
  if (parts.length !== 3) throw new ApiError(400, 'Formato de credencial de Google no válido.');

  // Intento 1: Verificación criptográfica RSA local con certificados públicos de Google en caché
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as { kid?: string; alg?: string };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      iss?: string;
      aud?: string;
      exp?: number;
      email?: string;
      email_verified?: boolean | string;
    };

    if (!cachedGoogleCerts || Date.now() > cachedGoogleCerts.expiresAt) {
      const certRes = await fetch('https://www.googleapis.com/oauth2/v3/certs', { signal: AbortSignal.timeout(8000) });
      if (certRes.ok) {
        const data = await certRes.json() as { keys?: Array<Record<string, string>> };
        if (Array.isArray(data.keys) && data.keys.length) {
          cachedGoogleCerts = { keys: data.keys, expiresAt: Date.now() + 3600 * 1000 };
        }
      }
    }

    const jwk = cachedGoogleCerts?.keys.find((k) => k.kid === header.kid);
    if (jwk && header.alg === 'RS256') {
      const pubKey = createPublicKey({ key: jwk as unknown as JsonWebKey, format: 'jwk' });
      const verifier = createVerify('RSA-SHA256');
      verifier.update(`${parts[0]}.${parts[1]}`);
      verifier.end();
      const validSig = verifier.verify(pubKey, Buffer.from(parts[2], 'base64url'));
      if (!validSig) throw new ApiError(401, 'Firma de credencial de Google no válida.');

      const validIssuer = payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com';
      if (!validIssuer) throw new ApiError(401, 'Emisor de credencial no autorizado.');
      if (payload.aud !== expectedClientId) throw new ApiError(401, 'El GOOGLE_CLIENT_ID no coincide con la credencial.');
      if (!payload.exp || Date.now() / 1000 > payload.exp + 30) throw new ApiError(401, 'La credencial expiró. Intenta nuevamente.');

      return {
        email: (payload.email || '').trim().toLowerCase(),
        verified: payload.email_verified === true || payload.email_verified === 'true',
      };
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.warn('Fallo verificación JWK primaria, usando respaldo tokeninfo:', err);
  }

  // Intento 2 (Respaldo): Endpoint tokeninfo de Google
  const verifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`;
  const googleRes = await fetch(verifyUrl, { signal: AbortSignal.timeout(10000) }).catch(() => null);
  if (!googleRes || !googleRes.ok) {
    throw new ApiError(503, 'No hubo conexión con los servidores de Google para validar el acceso. Reintenta en unos segundos.');
  }
  const info = await googleRes.json() as { aud?: string; email?: string; email_verified?: string | boolean };
  if (info.aud !== expectedClientId) throw new ApiError(401, 'El identificador de aplicación de Google no coincide.');
  return {
    email: (info.email || '').trim().toLowerCase(),
    verified: info.email_verified === true || info.email_verified === 'true',
  };
}

async function handleAuth(req: Request, action: string | undefined, url: URL) {
  if (!action && req.method === 'GET') {
    const email = verifySession(req);
    return json({ authenticated: Boolean(email), email, googleClientId: googleClientId() });
  }
  if (action === 'google' && req.method === 'POST') {
    const clientId = googleClientId();
    if (!clientId) throw new ApiError(500, 'Falta configurar GOOGLE_CLIENT_ID en las variables de Netlify.');
    if (authSecret().length < 16) throw new ApiError(500, 'Falta configurar AUTH_SECRET (mínimo 16 caracteres) en las variables de Netlify.');

    const body = await bounded(req, 32768);
    let credential = '';
    try {
      credential = JSON.parse(body.toString('utf8'))?.credential ?? '';
    } catch {
      throw new ApiError(400, 'Solicitud no válida.');
    }
    if (!credential) throw new ApiError(400, 'No se recibió la credencial de Google.');

    const { email, verified } = await verifyGoogleIdToken(credential, clientId);
    if (!verified || email !== allowedEmail()) {
      throw new ApiError(403, `Acceso denegado (${email || 'cuenta no verificada'}). Esta plataforma es exclusiva para ${allowedEmail()}.`);
    }

    const token = signToken({ email, exp: Date.now() + sessionMaxAgeSeconds * 1000 });
    const secure = url.protocol === 'https:' ? '; Secure' : '';
    const cookie = `${sessionCookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionMaxAgeSeconds}${secure}`;
    return json({ authenticated: true, email }, 200, { 'Set-Cookie': cookie });
  }
  if (action === 'logout' && req.method === 'POST') {
    const secure = url.protocol === 'https:' ? '; Secure' : '';
    const cookie = `${sessionCookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
    return json({ authenticated: false }, 200, { 'Set-Cookie': cookie });
  }
  return json({ error: 'Ruta de autenticación no encontrada.' }, 404);
}

async function bounded(req: Request, limit: number) {
  if (Number(req.headers.get('content-length')) > limit) throw new ApiError(413, 'La solicitud supera el tamaño permitido.');
  const reader = req.body?.getReader();
  if (!reader) throw new ApiError(400, 'No se recibió contenido.');
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        await reader.cancel();
        throw new ApiError(413, 'La solicitud supera el tamaño permitido.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, length);
}

function caseProcedibilidad(row: typeof cases.$inferSelect, record: typeof defaultRecord, overrideFiledDate?: string) {
  const analysisObj = row.analysis as { facts?: Record<string, unknown> } | null;
  return computeProcedibilidad({
    processId: record.processId || '',
    actType: record.type,
    act: record.act,
    analysisFacts: analysisObj?.facts || null,
    notificationDate: record.notificationDate || record.responseBase,
    responseFiledDate: overrideFiledDate || record.filed || record.responded,
    office: record.office,
    exclusions: Array.isArray(record.exclusions) ? record.exclusions : [],
  });
}

function detail(row: typeof cases.$inferSelect) {
  const record = { ...defaultRecord, ...row.record };
  if (record.reviewed && letterReviewIssue(row.client, record)) record.reviewed = false;
  const procedibilidad = caseProcedibilidad(row, record);
  return {
    id: row.id,
    client: row.client,
    version: row.version,
    files: row.files.map(({ name }) => name),
    record,
    analysis: row.analysis,
    deadlines: deadlines(record),
    procedibilidad,
    updatedAt: row.updatedAt,
  };
}

async function listCases(url: URL) {
  const search = clientKey(url.searchParams.get('search')?.slice(0, 180).trim() ?? '');
  const offset = Math.min(50000, Math.max(0, Number.parseInt(url.searchParams.get('offset') ?? '0', 10) || 0));
  const filter = search ? sql`(strpos(${cases.clientKey}, ${search}) > 0 or strpos(lower(${cases.record}->>'act'), ${search}) > 0)` : undefined;
  const [rows, [totals]] = await Promise.all([
    db.select({
      id: cases.id,
      client: cases.client,
      updatedAt: cases.updatedAt,
      act: sql<string>`${cases.record}->>'act'`,
      type: sql<string>`${cases.record}->>'type'`,
      filed: sql<string>`${cases.record}->>'filed'`,
      reviewed: sql<string>`${cases.record}->>'reviewed'`,
      analyzed: sql<boolean>`${cases.analysis} is not null`,
    }).from(cases).where(filter).orderBy(desc(cases.updatedAt), desc(cases.id)).offset(offset).limit(51),
    db.select({
      all: sql<number>`count(*)::int`,
      clients: sql<number>`count(distinct nullif(${cases.clientKey}, ''))::int`,
      filed: sql<number>`(count(*) filter (where ${cases.record}->>'filed' <> ''))::int`,
      review: sql<number>`(count(*) filter (where ${cases.analysis} is not null and ${cases.record}->>'reviewed' = 'false' and ${cases.record}->>'filed' = ''))::int`,
    }).from(cases),
  ]);
  return json({ items: rows.slice(0, 50), more: rows.length > 50, totals });
}

async function createCase(req: Request, actor: string) {
  const data = await bounded(req, pdfLimit + 32768);
  const form = await new Response(data, { headers: { 'Content-Type': req.headers.get('content-type') ?? '' } }).formData().catch(() => null);
  const files = form?.getAll('pdf') ?? [];
  if (!files.length || files.length > 4 || files.some((file) => typeof file === 'string')) throw new ApiError(400, 'Adjunta entre uno y cuatro archivos PDF.');
  const uploads = files as File[];
  if (uploads.reduce((sum, file) => sum + file.size, 0) > pdfLimit) throw new ApiError(413, 'Los PDF no pueden superar 8 MB en total.');
  for (const upload of uploads) {
    if (!/\.pdf$/i.test(upload.name) || await upload.slice(0, 5).text() !== '%PDF-') throw new ApiError(400, 'Adjunta archivos PDF válidos.');
  }
  const id = randomUUID();
  const prefix = pdfPrefix(id);
  const stored = [];
  const store = pdfStore();
  try {
    for (const [index, file] of uploads.entries()) {
      const key = `${prefix}${index}`;
      await store.set(key, await file.arrayBuffer());
      stored.push({ key, name: file.name.slice(0, 180).replace(/[\u0000-\u001f\u007f]/g, '') });
    }
    const [created] = await db.insert(cases).values({ id, client: '', clientKey: '', files: stored, record: defaultRecord, updatedBy: actor }).returning();
    return json(detail(created), 201);
  } catch (error) {
    await Promise.allSettled(stored.map(({ key }) => store.delete(key)));
    throw error;
  }
}

function resolveAnalysisErrorMessage(error: unknown, alternate: boolean): string {
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  const isOverloaded = /503|429|UNAVAILABLE|high demand|RESOURCE_EXHAUSTED|overloaded/i.test(rawMessage);
  const isModelNotFound = /404|NOT_FOUND|no longer available/i.test(rawMessage);
  const isTimeout = /timeout|timed out|deadline|AbortError/i.test(rawMessage);

  if (isOverloaded) return 'Los servidores de IA presentan alta demanda temporal en este instante (503/429). Espera 15 segundos y pulsa «Analizar PDF» nuevamente.';
  if (isModelNotFound) return 'El modelo configurado en GEMINI_MODEL no está habilitado para esta cuenta. Elimina o corrige GEMINI_MODEL en Netlify para activar la rotación automática.';
  if (isTimeout) return 'El análisis superó el tiempo máximo de respuesta por la extensión de los documentos. Pulsa «Analizar PDF» nuevamente.';

  if (alternate) {
    return rawMessage === 'PROPUESTA_REPETIDA'
      ? 'La propuesta obtenida repite la anterior. Reintenta para obtener otra redacción.'
      : `No se pudo generar una nueva propuesta (${rawMessage.slice(0, 140)}). El escrito actual no cambió.`;
  }

  const messages: Record<string, string> = {
    ACTO_NO_IDENTIFICADO: 'No se identificó un acto aduanero legible. Verifica el PDF principal.',
    NORMOGRAMA_NO_DISPONIBLE: 'No se pudo contrastar la normativa oficial. Reintenta más tarde.',
    SIN_FUNDAMENTO_VERIFICABLE: 'No se obtuvieron citas verificables para este acto. No se generó un dictamen.',
    DOCUMENTO_NO_DISPONIBLE: 'No se encontró uno de los PDF archivados.',
    RESPUESTA_INCOMPLETA: 'El modelo devolvió un borrador incompleto. Reintenta para regenerarlo.',
  };

  if (Object.hasOwn(messages, rawMessage)) return messages[rawMessage];
  const brief = rawMessage.replace(/\s+/g, ' ').slice(0, 160);
  return `No se completó el análisis (${brief || 'error inesperado'}). El expediente y sus PDF siguen guardados.`;
}

function analysisStream(row: typeof cases.$inferSelect, actor: string, alternate = false) {
  const encoder = new TextEncoder();
  let active = true;
  return new Response(new ReadableStream({
    async start(controller) {
      const send = (event: unknown) => {
        if (active) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      send({ progress: 'Cargando los PDF del expediente…' });
      const heartbeat = setInterval(() => send({}), 8000);
      let facts: Parameters<typeof populateCase>[2] | undefined;

      async function persist(extracted: Parameters<typeof populateCase>[2], analysis: Awaited<ReturnType<typeof analyze>> | null, warning?: string) {
        const { client, record } = populateCase(row.client, row.record, extracted, analysis);
        const existingPost = (row.analysis as Record<string, unknown> | null)?.postResponse;
        const mergedAnalysis = analysis && existingPost ? { ...analysis, postResponse: existingPost } : analysis;
        const [updated] = await db.update(cases).set({
          client,
          clientKey: clientKey(client),
          record,
          analysis: mergedAnalysis,
          version: row.version + 1,
          updatedAt: new Date(),
          updatedBy: actor,
        }).where(and(eq(cases.id, row.id), eq(cases.version, row.version))).returning();
        if (!updated) send({ error: 'El expediente cambió durante el análisis. Ábrelo de nuevo antes de reintentar.' });
        else send({ result: { ...detail(updated), analysisWarning: warning } });
      }

      try {
        const store = pdfStore();
        const files = await Promise.all(row.files.map(async ({ key, name }) => {
          const bytes = await store.get(key, { type: 'arrayBuffer' });
          if (!bytes) throw new Error('DOCUMENTO_NO_DISPONIBLE');
          return { name, bytes };
        }));
        if (alternate) {
          const proposal = await generateAlternateLetter(row.analysis, files, (progress) => send({ progress }));
          const [updated] = await db.update(cases).set({
            analysis: { ...row.analysis, ...proposal },
            version: row.version + 1,
            updatedAt: new Date(),
            updatedBy: actor,
          }).where(and(eq(cases.id, row.id), eq(cases.version, row.version))).returning();
          if (!updated) send({ error: 'El expediente cambió durante la generación. Ábrelo de nuevo antes de reintentar.' });
          else send({ result: detail(updated) });
          return;
        }
        const analysis = await analyze(files, (progress) => send({ progress }), (extracted) => { facts = extracted; });
        facts = undefined;
        await persist(analysis.facts, analysis);
      } catch (error) {
        console.error('Error en analysisStream:', error);
        const message = resolveAnalysisErrorMessage(error, alternate);
        if (facts && !row.analysis) {
          try {
            await persist(facts, null, `Se guardaron los datos del PDF. ${message}`);
          } catch {
            send({ error: message });
          }
        } else {
          send({ error: message });
        }
      } finally {
        clearInterval(heartbeat);
        if (active) controller.close();
      }
    },
    cancel() {
      active = false;
    },
  }), { headers: { ...headers, 'Content-Type': 'application/x-ndjson; charset=utf-8' } });
}

function postResponseStream(row: typeof cases.$inferSelect, actor: string, submittedText: string, submittedDate: string) {
  const encoder = new TextEncoder();
  let active = true;
  return new Response(new ReadableStream({
    async start(controller) {
      const send = (event: unknown) => {
        if (active) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      const heartbeat = setInterval(() => send({}), 8000);
      try {
        const record = { ...defaultRecord, ...row.record };
        const procedibilidadInfo = caseProcedibilidad(row, record, submittedDate);
        const postResponse = await analyzePostResponse({
          analysis: row.analysis,
          record,
          submittedText,
          submittedDate,
          procedibilidadInfo,
        }, (progress) => send({ progress }));

        const nextAnalysis = { ...(row.analysis || {}), postResponse };
        const [updated] = await db.update(cases).set({
          analysis: nextAnalysis,
          version: row.version + 1,
          updatedAt: new Date(),
          updatedBy: actor,
        }).where(and(eq(cases.id, row.id), eq(cases.version, row.version))).returning();

        if (!updated) send({ error: 'El expediente cambió durante la evaluación. Vuelve a abrirlo antes de reintentar.' });
        else send({ result: detail(updated) });
      } catch (error) {
        console.error('Error en postResponseStream:', error);
        send({ error: resolveAnalysisErrorMessage(error, false) });
      } finally {
        clearInterval(heartbeat);
        if (active) controller.close();
      }
    },
    cancel() {
      active = false;
    },
  }), { headers: { ...headers, 'Content-Type': 'application/x-ndjson; charset=utf-8' } });
}

async function deleteCase(req: Request, id: string) {
  const payload = await bounded(req, 1024);
  let version;
  try {
    version = JSON.parse(payload.toString('utf8'))?.version;
  } catch {
    throw new ApiError(400, 'JSON no válido.');
  }
  if (!Number.isSafeInteger(version) || version < 1 || version > 2147483647) throw new ApiError(400, 'La versión del expediente no es válida.');
  const prefix = pdfPrefix(id);
  await db.transaction(async (transaction) => {
    const [removed] = await transaction.delete(cases).where(and(eq(cases.id, id), eq(cases.version, version))).returning({ files: cases.files });
    if (!removed) throw new ApiError(409, 'El expediente cambió o ya no existe. Vuelve al registro para comprobarlo.');
    const files = removed.files.filter(({ key }) => key.startsWith(prefix));
    if (!files.length) return;
    const store = pdfStore();
    const results = await Promise.allSettled(files.map(({ key }) => store.delete(key)));
    if (results.some(({ status }) => status === 'rejected')) throw new ApiError(503, 'No se pudieron eliminar todos los PDF. Reintenta para completar la eliminación del expediente.');
  });
  return json({ deleted: true });
}

export default async function handler(req: Request) {
  let currentResource = '';
  try {
    const url = new URL(req.url);
    const [, api, resource, id, action, fileIndex, ...rest] = url.pathname.split('/');
    currentResource = resource || '';
    if (api !== 'api' || rest.length) return json({ error: 'Ruta no encontrada.' }, 404);

    const origin = req.headers.get('origin');
    if (['POST', 'PATCH', 'DELETE'].includes(req.method) && origin !== null && origin !== url.origin) {
      throw new ApiError(403, 'Origen de la solicitud no autorizado.');
    }

    if (resource === 'auth' && !action && !fileIndex) return await handleAuth(req, id, url);

    const actor = verifySession(req);
    if (!actor) return json({ error: 'Sesión requerida. Inicia sesión con tu cuenta autorizada de Google.' }, 401);

    if (resource === 'procedibilidad' && !action && !fileIndex && req.method === 'GET') {
      const processId = url.searchParams.get('processId') || 'acta_aprehension_ordinaria';
      const seccionalId = url.searchParams.get('seccionalId') || 'bogota';
      const notificationDate = url.searchParams.get('notificationDate') || '';
      const responseFiledDate = url.searchParams.get('responseFiledDate') || '';
      const selectableCatalog = CATALOGO_PROCESOS.filter((p) => p.id !== 'pendiente_confirmacion_manual');
      const resultado = computeProcedibilidad({ processId, seccionalId, notificationDate, responseFiledDate });

      if (!id) return json({ catalogo: selectableCatalog, seccionales: SECCIONALES_DIAN, resultado });
      if (id === 'pdf') {
        const pdfBytes = makeProcedibilidadPdf({ resultado });
        const slug = (resultado.proceso?.id || 'general').replace(/[^a-z0-9_-]/gi, '-');
        return new Response(new Uint8Array(pdfBytes), {
          headers: {
            ...headers,
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="Procedibilidad-Terminos-${slug}.pdf"`,
          },
        });
      }
      return json({ error: 'Ruta no encontrada.' }, 404);
    }

    if (resource !== 'cases') return json({ error: 'Ruta no encontrada.' }, 404);

    if (!id && req.method === 'GET') return await listCases(url);
    if (!id && req.method === 'POST') return await createCase(req, actor);
    if (!id || !uuid.test(id)) return json({ error: 'Expediente no encontrado.' }, 404);
    if (!action && !fileIndex && req.method === 'DELETE') return await deleteCase(req, id);
    const [row] = await db.select().from(cases).where(eq(cases.id, id)).limit(1);
    if (!row) return json({ error: 'Expediente no encontrado.' }, 404);
    if (!action && req.method === 'GET') return json(detail(row));

    if (!action && req.method === 'PATCH') {
      const payload = await bounded(req, 256 * 1024);
      let data;
      try {
        data = JSON.parse(payload.toString('utf8'));
      } catch {
        throw new ApiError(400, 'JSON no válido.');
      }
      const input = recordUpdate.safeParse(data);
      if (!input.success) throw new ApiError(400, input.error.issues[0]?.message ?? 'Revisa los datos del expediente.');
      const { record: manual, version } = input.data;
      const record = { ...defaultRecord, ...row.record, ...manual };
      if (record.reviewed) {
        const issue = letterReviewIssue(row.client, record);
        if (issue) throw new ApiError(400, issue);
      }
      const [updated] = await db.update(cases).set({
        record,
        version: version + 1,
        updatedAt: new Date(),
        updatedBy: actor,
      }).where(and(eq(cases.id, id), eq(cases.version, version))).returning();
      if (!updated) throw new ApiError(409, 'Otra persona modificó el expediente. Vuelve a abrirlo para continuar.');
      return json(detail(updated));
    }

    if ((action === 'analysis' || action === 'word-proposal') && !fileIndex && req.method === 'POST') {
      const alternate = action === 'word-proposal';
      if (alternate && !row.analysis) throw new ApiError(409, 'Genera el dictamen antes de solicitar otra respuesta.');
      const data = await bounded(req, 1024);
      let input;
      try {
        input = JSON.parse(data.toString('utf8'));
      } catch {
        throw new ApiError(400, 'JSON no válido.');
      }
      if (input?.confirmProcessing !== true) throw new ApiError(400, alternate ? 'Confirma el procesamiento de los PDF y del dictamen por IA.' : 'Confirma el procesamiento de los PDF por IA.');
      if (alternate && input.version !== row.version) throw new ApiError(409, 'El expediente cambió. Vuelve a abrirlo antes de generar otra propuesta.');
      return analysisStream(row, actor, alternate);
    }

    if (action === 'post-response' && !fileIndex && req.method === 'POST') {
      if (!row.analysis) throw new ApiError(409, 'Analiza primero el acto principal antes de evaluar los escenarios post-respuesta.');
      const data = await bounded(req, 128 * 1024);
      let input;
      try {
        input = JSON.parse(data.toString('utf8'));
      } catch {
        throw new ApiError(400, 'JSON no válido.');
      }
      if (input?.confirmProcessing !== true) throw new ApiError(400, 'Confirma el procesamiento por IA.');
      if (input.version !== row.version) throw new ApiError(409, 'El expediente cambió. Vuelve a abrirlo para continuar.');
      const submittedText = String(input.submittedText || row.record?.body || row.analysis?.letter || '').trim();
      if (submittedText.length < 30) throw new ApiError(400, 'Ingresa o genera primero el texto de la objeción, respuesta o actuación presentada.');
      const submittedDate = String(input.submittedDate || '').trim();
      return postResponseStream(row, actor, submittedText, submittedDate);
    }

    if (action === 'procedibilidad-pdf' && !fileIndex && req.method === 'GET') {
      const record = { ...defaultRecord, ...row.record };
      const resultado = caseProcedibilidad(row, record);
      const pdfBytes = makeProcedibilidadPdf({
        resultado,
        caseContext: {
          client: row.client,
          clientNit: record.clientNit,
          act: record.act,
          type: record.type,
          office: record.office,
          filed: record.filed,
          radicado: record.radicado,
        },
      });
      return new Response(new Uint8Array(pdfBytes), {
        headers: {
          ...headers,
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="Procedibilidad-Terminos-Expediente.pdf"',
        },
      });
    }

    if (action === 'pdf' && fileIndex && /^\d$/.test(fileIndex) && req.method === 'GET') {
      const file = row.files[Number(fileIndex)];
      const data = file ? await pdfStore().get(file.key, { type: 'arrayBuffer' }) : null;
      if (!data) throw new ApiError(404, 'PDF no encontrado.');
      const inline = url.searchParams.get('inline') === '1';
      const disposition = `${inline ? 'inline' : 'attachment'}; filename="documento-${Number(fileIndex) + 1}.pdf"`;
      return new Response(data, { headers: { ...headers, 'Content-Type': 'application/pdf', 'Content-Disposition': disposition } });
    }

    if (action === 'pdfs' && !fileIndex && req.method === 'POST') {
      if (row.files.length >= 10) throw new ApiError(400, 'El expediente ya alcanzó el máximo de 10 documentos PDF.');
      const data = await bounded(req, pdfLimit + 32768);
      const form = await new Response(data, { headers: { 'Content-Type': req.headers.get('content-type') ?? '' } }).formData().catch(() => null);
      const files = form?.getAll('pdf') ?? [];
      if (!files.length || files.some((file) => typeof file === 'string')) throw new ApiError(400, 'Adjunta al menos un archivo PDF válido.');
      const uploads = files as File[];
      if (row.files.length + uploads.length > 10) throw new ApiError(400, 'No puedes superar 10 archivos PDF por expediente.');
      if (uploads.reduce((sum, file) => sum + file.size, 0) > pdfLimit) throw new ApiError(413, 'Los PDF adjuntados no pueden superar 8 MB en total.');
      for (const upload of uploads) {
        if (!/\.pdf$/i.test(upload.name) || await upload.slice(0, 5).text() !== '%PDF-') throw new ApiError(400, 'Adjunta archivos PDF válidos.');
      }
      const store = pdfStore();
      const prefix = pdfPrefix(id);
      const baseIndex = row.files.length;
      const added: Array<{ key: string; name: string }> = [];
      try {
        for (const [offsetIdx, file] of uploads.entries()) {
          const slot = baseIndex + offsetIdx;
          const key = `${prefix}${slot}-${randomUUID().slice(0, 8)}`;
          await store.set(key, await file.arrayBuffer());
          added.push({ key, name: file.name.slice(0, 180).replace(/[\u0000-\u001f\u007f]/g, '') });
        }
        const [updated] = await db.update(cases).set({
          files: [...row.files, ...added],
          version: row.version + 1,
          updatedAt: new Date(),
          updatedBy: actor,
        }).where(and(eq(cases.id, id), eq(cases.version, row.version))).returning();
        if (!updated) throw new ApiError(409, 'El expediente cambió. Vuelve a abrirlo antes de adjuntar más PDF.');
        return json(detail(updated));
      } catch (error) {
        await Promise.allSettled(added.map(({ key }) => store.delete(key)));
        throw error;
      }
    }

    if (action === 'word' && !fileIndex && req.method === 'GET') {
      const record = { ...defaultRecord, ...row.record };
      if (!record.body.trim()) throw new ApiError(409, 'Guarda el cuerpo del escrito antes de descargarlo.');
      const reviewed = record.reviewed && !letterReviewIssue(row.client, record);
      const document = await makeLetter(row.client, { ...record, reviewed });
      const filename = reviewed ? 'Respuesta-DIAN.docx' : 'Borrador-Respuesta-DIAN.docx';
      return new Response(new Uint8Array(document), {
        headers: {
          ...headers,
          'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    }

    return json({ error: 'Ruta no encontrada.' }, 404);
  } catch (error) {
    console.error('Error en handler API:', error);
    if (error instanceof ApiError) return json({ error: error.message }, error.status);
    if (currentResource === 'auth') {
      const detailMsg = error instanceof Error ? error.message.replace(/\s+/g, ' ').slice(0, 140) : 'fallo interno';
      return json({ error: `No fue posible validar el inicio de sesión (${detailMsg}).` }, 500);
    }
    return json({ error: 'No fue posible completar la operación. Intenta nuevamente.' }, 500);
  }
}
// FIN DE INDEX.TS
