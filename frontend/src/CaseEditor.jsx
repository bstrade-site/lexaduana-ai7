import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowUpRight, BookOpen, CalendarClock, Check, CircleAlert, Compass, Copy, Eye, FileCheck2, FileText, Files, GitBranch, Scale, Sparkles, Trash2, UploadCloud, X } from 'lucide-react';
import { api, readAnalysis } from './api.js';
import { letterClipboardHtml, letterRecipient } from './letter-format.mjs';

const tabs = [
  [Files, 'Ficha del expediente'],
  [Scale, 'Dictamen'],
  [FileCheck2, 'Respuesta Word'],
  [GitBranch, 'Seguimiento y escenarios'],
];
const letterFields = new Set(['city', 'clientNit', 'letterOffice', 'subject', 'signer', 'signerId', 'capacity', 'contact', 'body', 'attachments']);
const editableFields = [...letterFields, 'processId', 'responded', 'filed', 'radicado', 'outcome', 'exclusions', 'reviewed'];

function Label({title, hint, children}) {
  return <label>{title}{children}{hint && <small>{hint}</small>}</label>;
}

function Section({icon: Icon, title, subtitle, children}) {
  return <section className="panel editor-section"><div className="editor-heading"><span className="metric-icon"><Icon size={20}/></span><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div></div>{children}</section>;
}

function formatDate(value) {
  return value ? new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`)) : 'Por confirmar';
}

function Datum({title, value, evidence}) {
  return <div><dt>{title}</dt><dd>{value || 'No identificado'}{evidence && <small>{evidence}</small>}</dd></div>;
}

function PdfPreviewModal({ caseId, index, name, close }) {
  const dialog = useRef(null);
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);
  const inlineUrl = `/api/cases/${caseId}/pdf/${index}?inline=1`;
  const downloadUrl = `/api/cases/${caseId}/pdf/${index}`;
  return <dialog ref={dialog} className="modal" style={{ maxWidth: '860px', width: '92vw' }} aria-label={`Vista previa de ${name}`} onCancel={(event) => { event.preventDefault(); close(); }}>
    <div className="modal-head">
      <h2>{name}</h2>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <a className="button outline" href={downloadUrl} download><ArrowDownToLine size={15}/> Descargar</a>
        <button type="button" className="icon-button" onClick={close} aria-label="Cerrar"><X size={20}/></button>
      </div>
    </div>
    <iframe src={inlineUrl} title={name} style={{ width: '100%', height: '68vh', border: '1px solid #d6d0c4', borderRadius: '8px', background: '#fff' }}/>
  </dialog>;
}

function Roadmap({roadmap, citations}) {
  const references = new Map(citations.map((source) => [source.id, source]));
  return <Section icon={CalendarClock} title="Hoja de ruta de defensa" subtitle="Orden de actuación recomendado, sujeto a revisión jurídica. No forma parte del escrito para la DIAN.">
    <p className="subtle-box"><strong>Recomendación prioritaria:</strong> {roadmap.recommendation}</p>
    <ol className="roadmap">{roadmap.steps.map((step, index) => <li key={index}>
      <p className="roadmap-kicker">Paso {String(index + 1).padStart(2, '0')} · {step.timing}</p>
      <h3>{step.title}</h3>
      <p>{step.action}</p>
      <dl><div><dt>Responsable</dt><dd>{step.owner}</dd></div><div><dt>Entregable o constancia</dt><dd>{step.deliverable}</dd></div>{step.contingency && <div><dt>Si surge un obstáculo</dt><dd>{step.contingency}</dd></div>}</dl>
      <div className="roadmap-sources">{[...new Set(step.articleIds)].map((id) => {
        const source = references.get(id);
        return source && <a key={id} href={source.url} target="_blank" rel="noreferrer">{source.name} · art. {source.article} <ArrowUpRight size={13}/></a>;
      })}</div>
    </li>)}</ol>
  </Section>;
}

function ProcedibilidadCard({ caseId, procedibilidad, selectedProcessId, onSelectProcess, locked, dirty }) {
  if (!procedibilidad?.proceso) return null;
  const { proceso: proc, seccional: sec, fechasCalculadas: fechas, opcionesCatalogo = [], clasificacionModo } = procedibilidad;
  const isPending = Boolean(proc.requiresManualConfirmation);

  const modeBadge = clasificacionModo === 'manual'
    ? 'Confirmada manualmente por el abogado'
    : isPending
      ? 'Requiere selección manual del tipo específico de acto'
      : 'Detectada automáticamente por contenido del acto';

  return (
    <Section icon={Compass} title="Procedibilidad, etapa siguiente y jurisdicción" subtitle={`${modeBadge} · ${proc.nombre}`}>
      {isPending && (
        <p className="alert" role="alert" style={{ marginBottom: '14px' }}>
          Para evitar errores procesales, el sistema no asigna rutas por descarte cuando la denominación del acto es genérica. Selecciona abajo el tipo exacto de acto administrativo y pulsa <strong>Guardar cambios</strong>.
        </p>
      )}
      {opcionesCatalogo.length > 0 && (
        <div className="fields" style={{ marginBottom: '14px' }}>
          <label>
            Verificar o fijar manualmente la ruta procesal del acto
            <select
              disabled={locked}
              value={selectedProcessId || ''}
              onChange={(e) => onSelectProcess(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d6d0c4', background: '#fff', marginTop: '4px' }}
            >
              <option value="">Detección automática según contenido del PDF</option>
              {opcionesCatalogo.filter((o) => o.id !== 'pendiente_confirmacion_manual').map((opt) => (
                <option key={opt.id} value={opt.id}>{opt.nombre}</option>
              ))}
            </select>
            <small>Si cambias esta selección, pulsa «Guardar cambios» arriba a la derecha para actualizar la ficha y el PDF descargable.</small>
          </label>
        </div>
      )}
      <dl className="facts ficha-facts">
        <Datum title="Etapa actual" value={proc.etapaActual}/>
        <Datum title="Actuación procedente ahora" value={proc.actuacionSiguiente} evidence={proc.normaBase}/>
        <Datum title="Requisito de procedibilidad" value={proc.requisitoProcedibilidad}/>
        <Datum title="Dependencia / Entidad competente" value={proc.entidadDestino}/>
      </dl>
      <div className="term-grid" style={{ marginTop: '14px' }}>
        <div className="term-box stack">
          <h3>Régimen de término del interesado</h3>
          <p>{proc.usuarioPlazoTexto}</p>
          {fechas?.vencimientoActuacionUsuario && (
            <div className="term-result"><CalendarClock size={17}/><span>Límite estimado por norma: <strong>{formatDate(fechas.vencimientoActuacionUsuario)}</strong></span></div>
          )}
        </div>
        <div className="term-box stack">
          <h3>Régimen de decisión DIAN y Silencio Positivo</h3>
          <p>{proc.dianPlazoTexto}</p>
          {fechas?.vencimientoMaximoDianSilencioPositivo && (
            <div className="term-result"><CalendarClock size={17}/><span>Límite estimado DIAN: <strong>{formatDate(fechas.vencimientoMaximoDianSilencioPositivo)}</strong></span></div>
          )}
          <p className="muted small">{proc.silencioPositivo}</p>
        </div>
      </div>
      {proc.checklistEtapa?.length > 0 && (
        <div style={{ marginTop: '14px' }}>
          <h3>Puntos críticos de control en esta etapa</h3>
          <ul className="checklist">
            {proc.checklistEtapa.map((item, idx) => <li key={idx}>{item}</li>)}
          </ul>
        </div>
      )}
      {sec && (
        <dl className="facts ficha-facts" style={{ marginTop: '14px' }}>
          <Datum title="Jurisdicción territorial" value={`${sec.nombre} (${sec.ciudad})`}/>
          <Datum title="Procuraduría competente (si aplica conciliación)" value={sec.procuraduria} evidence={`Traslado judicial DIAN: ${sec.buzonJudicialDian}`}/>
          <Datum title="Juez Contencioso (menor cuantía)" value={sec.contenciosoMenorCuantia} evidence={sec.canalJudicial}/>
          <Datum title="Tribunal Contencioso (mayor cuantía)" value={sec.contenciosoMayorCuantia}/>
        </dl>
      )}
      <div style={{ marginTop: '16px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
        {dirty ? (
          <span className="muted small">Guarda primero los cambios pendientes para descargar el PDF con la ruta actualizada.</span>
        ) : (
          <a className="button outline" href={`/api/cases/${caseId}/procedibilidad-pdf`} download>
            <ArrowDownToLine size={16}/> Descargar PDF de Procedibilidad y Términos
          </a>
        )}
      </div>
    </Section>
  );
}

export function CaseEditor({entry, updated, back, confirmDelete}) {
  const [tab, setTab] = useState(0);
  const [record, setRecord] = useState(entry.record);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copyNotice, setCopyNotice] = useState('');
  const [progress, setProgress] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingExtra, setUploadingExtra] = useState(false);
  const [draggingExtra, setDraggingExtra] = useState(false);
  const [extraDate, setExtraDate] = useState('');
  const [previewPdf, setPreviewPdf] = useState(null);
  const [consent, setConsent] = useState(false);
  const [wordConsent, setWordConsent] = useState(false);
  const [postConsent, setPostConsent] = useState(false);
  const [submittedText, setSubmittedText] = useState(() => entry.record?.body || entry.analysis?.letter || '');
  const [submittedDate, setSubmittedDate] = useState(() => entry.record?.filed || entry.record?.responded || '');
  const [showProposal, setShowProposal] = useState(false);
  const autoStarted = useRef(false);
  const bodyInput = useRef(null);
  const analysis = entry.analysis;
  const facts = analysis?.facts;
  const postResponse = analysis?.postResponse;
  const exclusions = Array.isArray(record.exclusions) ? record.exclusions : [];
  const dirty = editableFields.some((key) => {
    if (key === 'exclusions') return JSON.stringify(exclusions) !== JSON.stringify(entry.record.exclusions || []);
    return (record[key] ?? '') !== (entry.record[key] ?? '');
  });
  const locked = saving || uploadingExtra || Boolean(progress);
  const matchesProposal = analysis && record.body === analysis.letter.slice(0, 60000) && record.subject === analysis.subject.slice(0, 250);
  const remainingSlots = Math.max(0, 10 - entry.files.length);

  function assign(patch, reset = true) {
    setRecord((current) => ({ ...current, ...patch, ...(reset && Object.keys(patch).some((key) => letterFields.has(key) && patch[key] !== current[key]) ? { reviewed: false } : {}) }));
    if ('body' in patch) setCopyNotice('');
    setNotice('');
  }
  function field(key, title, props = {}) {
    const { hint, ...rest } = props;
    return <Label title={title} hint={hint}><input {...rest} disabled={locked} value={record[key] ?? ''} onChange={(event) => assign({ [key]: event.target.value })}/></Label>;
  }
  function addExclusionDate() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(extraDate)) return;
    if (!exclusions.includes(extraDate)) {
      assign({ exclusions: [...exclusions, extraDate].sort() }, false);
    }
    setExtraDate('');
  }
  function removeExclusionDate(target) {
    assign({ exclusions: exclusions.filter((d) => d !== target) }, false);
  }

  async function uploadExtraPdfList(fileList) {
    const incoming = [...(fileList || [])];
    if (!incoming.length) return;
    setError('');
    setNotice('');

    const nonPdf = incoming.some((file) => !/\.pdf$/i.test(file.name) && file.type !== 'application/pdf');
    if (nonPdf) {
      setError('Solo se admiten archivos en formato PDF.');
      return;
    }
    if (incoming.length > remainingSlots) {
      setError(`Solo puedes anexar ${remainingSlots} archivo(s) más (máximo 10 PDF por expediente).`);
      return;
    }
    if (incoming.reduce((sum, f) => sum + f.size, 0) > 8 * 1024 * 1024) {
      setError('Los PDF adjuntados en esta tanda no pueden superar 8 MB en total. Súbelos en tandas más pequeñas.');
      return;
    }

    setUploadingExtra(true);
    try {
      const form = new FormData();
      for (const f of incoming) form.append('pdf', f);
      const next = await api(`/api/cases/${entry.id}/pdfs`, { method: 'POST', body: form });
      setRecord(next.record);
      updated(next);
      setNotice('Documentos soporte agregados al expediente.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setUploadingExtra(false);
    }
  }

  function handleExtraDragOver(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!locked && !draggingExtra) setDraggingExtra(true);
  }

  function handleExtraDragLeave(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setDraggingExtra(false);
    }
  }

  function handleExtraDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    setDraggingExtra(false);
    if (locked) return;
    void uploadExtraPdfList(event.dataTransfer?.files);
  }

  async function copyBody() {
    setCopyNotice('');
    if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
      try {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([letterClipboardHtml(record.body)], { type: 'text/html' }),
          'text/plain': new Blob([record.body], { type: 'text/plain' }),
        })]);
        setCopyNotice('Cuerpo copiado con formato. En Word, pega con «Mantener formato de origen».');
        return;
      } catch {}
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(record.body);
        setCopyNotice('Cuerpo copiado como texto, con sus saltos de línea.');
        return;
      }
    } catch {}
    bodyInput.current?.focus();
    bodyInput.current?.select();
    setCopyNotice('El navegador no permitió copiar automáticamente. Usa Ctrl+C o ⌘+C para copiar el texto seleccionado.');
  }
  async function save() {
    setSaving(true); setError(''); setNotice('');
    try {
      const payloadRecord = Object.fromEntries(editableFields.map((key) => [key, key === 'exclusions' ? exclusions : (record[key] ?? '')]));
      const next = await api(`/api/cases/${entry.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: entry.version, record: payloadRecord }),
      });
      setRecord(next.record);
      updated(next); setNotice('Cambios guardados y procedibilidad actualizada.');
    } catch (failure) { setError(failure.message); }
    finally { setSaving(false); }
  }
  const run = useCallback(async () => {
    setError(''); setNotice(''); setProgress('Preparando el análisis…');
    try {
      const next = await readAnalysis(entry.id, setProgress);
      setRecord(next.record);
      if (!submittedText && next.analysis?.letter) setSubmittedText(next.analysis.letter);
      updated(next); setShowProposal(false);
      if (next.analysisWarning) setError(next.analysisWarning);
      else setNotice('Ficha actualizada y dictamen generado. Revisa la procedibilidad, las fuentes y los plazos antes de actuar.');
    }
    catch (failure) { setError(failure.message); }
    finally { setProgress(''); setConsent(false); }
  }, [entry.id, submittedText, updated]);

  async function generateWord() {
    setError(''); setNotice(''); setCopyNotice(''); setProgress('Preparando una nueva respuesta…');
    try {
      updated(await readAnalysis(entry.id, setProgress, 'word-proposal', entry.version));
      setShowProposal(true);
      setNotice('Nueva propuesta disponible. Tu escrito actual no se modificó.');
    } catch (failure) { setError(failure.message); }
    finally { setProgress(''); setWordConsent(false); }
  }

  async function runPostResponse() {
    setError(''); setNotice(''); setProgress('Analizando proceso general, términos DIAN y escenarios futuros…');
    try {
      const next = await readAnalysis(entry.id, setProgress, 'post-response', entry.version, {
        submittedText,
        submittedDate,
      });
      setRecord(next.record);
      updated(next);
      setNotice('Análisis post-respuesta generado. Revisa el plazo de decisión de la autoridad y los caminos proyectados.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setProgress('');
      setPostConsent(false);
    }
  }

  function applyProposal() {
    assign({ body: analysis.letter.slice(0, 60000), subject: analysis.subject.slice(0, 250) });
    setSubmittedText(analysis.letter.slice(0, 60000));
    setShowProposal(false);
    setNotice('Propuesta aplicada al editor. Guarda los cambios para descargarla.');
  }

  useEffect(() => {
    if (!entry.analyzeOnOpen || autoStarted.current) return;
    autoStarted.current = true;
    void run();
  }, [entry.analyzeOnOpen, run]);

  function switchTab(index) { setTab(index); setError(''); setNotice(''); setCopyNotice(''); }

  return <div className="case-editor">
    <button className="text-button back" onClick={back} disabled={locked}><ArrowLeft size={16}/> Volver a expedientes</button>
    <div className="page-head editor-page-head"><div><div className="eyebrow"><i/> EXPEDIENTE ADUANERO</div><h1>{entry.client || 'Cliente por identificar'}</h1><p>{entry.record.type || 'Acto administrativo DIAN'}{entry.record.act ? ` · ${entry.record.act}` : ''}</p></div><button className="button primary" disabled={locked || !dirty} onClick={save}><Check size={18}/> {saving ? 'Guardando…' : 'Guardar cambios'}</button></div>
    <nav aria-label="Secciones del expediente" className="editor-tabs">{tabs.map(([Icon, title], index) => <button key={title} className={tab === index ? 'active' : ''} aria-current={tab === index ? 'page' : undefined} disabled={locked} onClick={() => switchTab(index)}><Icon size={17}/> {title}</button>)}</nav>
    {error && <p className="alert" role="alert">{error}</p>}
    {notice && <p className="notice" role="status">{notice}</p>}
    {dirty && !notice && <p className="unsaved" role="status">Tienes cambios sin guardar.</p>}
    {progress && <p className="analysis-progress" role="status"><i/>{progress}</p>}

    {tab === 0 && <>
      <Section icon={Files} title="Identificación del acto" subtitle="Ficha automática · Datos identificados en el PDF principal.">
        {!analysis && !progress && <p className="subtle-box">Si falta información, puedes ejecutar o reintentar el análisis desde <button className="text-button" onClick={() => switchTab(1)}>Dictamen</button>.</p>}
        <dl className="facts ficha-facts">
          <Datum title="Cliente" value={entry.client} evidence={record.clientEvidence || (entry.client ? 'Nombre registrado previamente; sin constancia extraída.' : '')}/>
          <Datum title="Número del acto" value={record.act}/>
          <Datum title="Tipo de acto" value={record.type}/>
          <Datum title="Dirección seccional o dependencia" value={record.office}/>
        </dl>
        <div className="file-links">
          {entry.files.map((name, index) => (
            <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="button outline" onClick={() => setPreviewPdf({ index, name })}>
                <Eye size={16}/> Ver {index === 0 ? 'Acto principal' : `Soporte ${index}`}: {name}
              </button>
              <a className="text-button" href={`/api/cases/${entry.id}/pdf/${index}`} download><ArrowDownToLine size={15}/> Descargar</a>
            </div>
          ))}
        </div>
        {remainingSlots > 0 && (
          <div style={{ marginTop: '16px' }}>
            <label
              className="upload"
              onDragEnter={handleExtraDragOver}
              onDragOver={handleExtraDragOver}
              onDragLeave={handleExtraDragLeave}
              onDrop={handleExtraDrop}
              style={{
                padding: '18px 20px',
                ...(draggingExtra ? {
                  borderColor: '#9a5b32',
                  backgroundColor: 'rgba(154, 91, 50, 0.08)',
                  transform: 'scale(1.01)',
                  transition: 'all 0.15s ease',
                } : {}),
              }}
            >
              <UploadCloud size={21}/>
              <strong>
                {uploadingExtra
                  ? 'Subiendo soportes al expediente…'
                  : draggingExtra
                    ? 'Suelta los PDF soporte aquí para anexarlos'
                    : 'Arrastra y suelta PDFs soporte aquí o haz clic para anexar'}
              </strong>
              <span>Disponibles {remainingSlots} de 10 espacios en este expediente · Máx. 8 MB por tanda</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                multiple
                disabled={locked}
                onChange={(event) => {
                  const files = event.target.files;
                  void uploadExtraPdfList(files);
                  event.target.value = '';
                }}
              />
            </label>
          </div>
        )}
      </Section>

      <ProcedibilidadCard
        caseId={entry.id}
        procedibilidad={entry.procedibilidad}
        selectedProcessId={record.processId || ''}
        onSelectProcess={(val) => assign({ processId: val }, false)}
        locked={locked}
        dirty={dirty}
      />

      <Section icon={CalendarClock} title="Notificación y términos extraídos del acto" subtitle="La fecha base se toma del evento acreditado que da inicio al término; no siempre coincide con la notificación.">
        <dl className="facts ficha-facts">
          <Datum title="Fecha de notificación" value={record.notificationDate && formatDate(record.notificationDate)} evidence={record.notificationEvidence || facts?.notificationEvidence}/>
          <Datum title="Modalidad" value={record.notificationMethod}/>
        </dl>
        <p className="muted small">Los vencimientos son estimados: se cuentan días hábiles posteriores a la fecha base descontando sábados, domingos y festivos oficiales de Colombia. Verifica la norma, los cierres y las suspensiones antes de actuar.</p>
        <div className="term-grid">{[['response', 'Término para responder'], ['authority', 'Término de la DIAN para decidir']].map(([prefix, title]) => <div className="term-box stack" key={prefix}>
          <h3>{title}</h3>
          <dl className="facts term-facts">
            <Datum title="Fecha base (no se cuenta)" value={record[`${prefix}Base`] && formatDate(record[`${prefix}Base`])} evidence={record[`${prefix}BaseEvidence`]}/>
            <Datum title="Plazo en días hábiles" value={record[`${prefix}Days`]} evidence={record[`${prefix}Rule`]}/>
          </dl>
          <div className="term-result"><CalendarClock size={17}/><span>Vencimiento estimado <strong>{formatDate(entry.deadlines[prefix])}</strong></span></div>
        </div>)}</div>
        <div className="stack" style={{ marginTop: '14px' }}>
          <label>
            Fechas inhábiles adicionales / contingencias DIAN
            <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
              <input type="date" disabled={locked} value={extraDate} onChange={(e) => setExtraDate(e.target.value)}/>
              <button type="button" className="button outline" disabled={locked || !extraDate} onClick={addExclusionDate}>Agregar fecha inhábil</button>
            </div>
            <small>Usa este campo si hubo suspensión de términos o contingencia informática acreditada.</small>
          </label>
          {exclusions.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {exclusions.map((d) => (
                <span key={d} className="subtle-box" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px' }}>
                  {d}
                  <button type="button" className="icon-button" disabled={locked} onClick={() => removeExclusionDate(d)} aria-label={`Quitar fecha ${d}`}><X size={13}/></button>
                </span>
              ))}
            </div>
          )}
        </div>
      </Section>

      <Section icon={Scale} title="Valor declarado de la mercancía" subtitle="Solo se muestra si el PDF lo identifica expresamente como valor declarado, no como avalúo o sanción.">
        <dl className="facts term-facts"><Datum title="Importe declarado" value={record.declared && record.currency && `${record.declared} ${record.currency}`} evidence={record.declaredEvidence}/></dl>
      </Section>

      <Section icon={FileCheck2} title="Respuesta, radicación y resolución" subtitle="Registra las fechas reales y la decisión final; exportar el Word no equivale a radicar.">
        <div className="fields">
          {field('responded', 'Fecha de respuesta', { type: 'date' })}{field('filed', 'Fecha de radicación', { type: 'date' })}
          {field('radicado', 'Número de radicado', { maxLength: 120, placeholder: 'Número de confirmación DIAN' })}
        </div>
        <Label title="Resolución o resultado del expediente"><textarea rows="4" value={record.outcome} disabled={locked} maxLength={10000} onChange={(event) => assign({ outcome: event.target.value })} placeholder="Decisión, fecha y referencias del resultado"/></Label>
      </Section>

      <Section icon={Trash2} title="Eliminar expediente" subtitle="Elimina este expediente, su dictamen, su respuesta y los PDF asociados.">
        <button type="button" className="button danger-outline" disabled={locked} onClick={() => confirmDelete(dirty)}><Trash2 size={17}/> Eliminar expediente</button>
      </Section>
    </>}

    {tab === 1 && <>
      <Section icon={Sparkles} title={analysis ? 'Análisis documental y normativo' : 'Generar dictamen'} subtitle="La IA contrasta el acto con fuentes oficiales. El resultado necesita revisión jurídica.">
        {!analysis && <p className="muted">Se identifican los hechos, las pruebas disponibles, el valor declarado y los términos que podrían aplicar según el tipo de acto y su régimen.</p>}
        <label className="check-line"><input type="checkbox" checked={consent} disabled={locked} onChange={(event) => setConsent(event.target.checked)}/> Confirmo que el equipo está autorizado a procesar estos PDF con el proveedor de IA.</label>
        <button className="button primary" onClick={run} disabled={locked || !consent || dirty}><Sparkles size={17}/> {analysis ? 'Volver a analizar' : 'Analizar PDF'}</button>
      </Section>
      {analysis && <>
        <Section icon={FileText} title="Hallazgos del acto" subtitle="Contrasta los hechos extraídos con el PDF original.">
          <dl className="facts"><div><dt>Acto</dt><dd>{facts.type}{facts.act ? ` · ${facts.act}` : ''}</dd></div><div><dt>Notificación detectada</dt><dd>{facts.notificationDate || 'Sin fecha acreditada'}{facts.notificationMethod ? ` · ${facts.notificationMethod}` : ''}<small>{facts.notificationEvidence}</small></dd></div><div><dt>Valor declarado</dt><dd>{facts.declared && facts.currency ? `${facts.declared} ${facts.currency}` : 'No identificado'}<small>{facts.declaredEvidence}</small></dd></div></dl>
          <p className="prose">{facts.facts}</p>{facts.issues && <p className="subtle-box">{facts.issues}</p>}
        </Section>
        <Section icon={Scale} title="Dictamen para revisión" subtitle={`Fuentes consultadas el ${formatDate(analysis.checkedAt)}.`}>
          {analysis.unavailable.length > 0 && <p className="alert">No se pudieron consultar: {analysis.unavailable.join(', ')}.</p>}
          <p className="prose">{analysis.opinion}</p>
          {analysis.missing.length > 0 && <><h3>Verificaciones pendientes</h3><ul className="checklist">{analysis.missing.map((item, index) => <li key={index}>{item}</li>)}</ul></>}
          <div className="term-grid">{[['Término del interesado', analysis.clientTerm], ['Término de la DIAN', analysis.authorityTerm]].map(([title, term]) => <div className="term-box" key={title}><h3>{title}</h3><p><strong>{term.days !== null ? `${term.days} ${term.unit}` : 'No aplica o pendiente de verificación'}</strong></p><p>{term.event}</p><p className="muted">{term.reasoning}</p></div>)}</div>
          <h3>Fuentes oficiales citadas</h3><div className="source-list">{analysis.citations.map((source) => <a key={source.id} href={source.url} target="_blank" rel="noreferrer"><BookOpen size={18}/><span><strong>{source.name} · art. {source.article}</strong><small>{source.heading}</small></span><ArrowUpRight size={16}/></a>)}</div>
        </Section>
        {analysis.roadmap ? <Roadmap roadmap={analysis.roadmap} citations={analysis.citations}/> : <Section icon={CalendarClock} title="Hoja de ruta de defensa"><p className="muted">Este dictamen es anterior a la hoja de ruta. Vuelve a analizar el PDF para generarla y actualizar la ficha.</p></Section>}
      </>}
    </>}

    {tab === 2 && <Section icon={FileCheck2} title="Escrito dirigido a la DIAN" subtitle="Completa el encabezado y la firma. El Word contiene solo la actuación formal, no el dictamen interno.">
      <div className="subtle-box instruction"><CircleAlert size={18}/><span>Antes de firmar, coteja la dependencia destinataria con el acto y revisa los hechos, las citas, los anexos y el canal de radicación. La aplicación no presenta el escrito.</span></div>
      {analysis ? <div className="word-proposal stack">
        <label className="check-line"><input type="checkbox" checked={wordConsent} disabled={locked} onChange={(event) => setWordConsent(event.target.checked)}/> Confirmo que puedo procesar los PDF del expediente, el dictamen y la propuesta anterior con el proveedor de IA.</label>
        <div className="action-row">
          <button type="button" className="button outline" disabled={locked || !wordConsent} onClick={generateWord}><Sparkles size={16}/> Generar nueva Respuesta Word</button>
          {!showProposal && <button type="button" className="button outline" disabled={locked || matchesProposal} onClick={() => setShowProposal(true)}>Ver propuesta disponible</button>}
        </div>
        {showProposal && <div className="stack">
          <p><strong>Propuesta · {analysis.subject}</strong></p>
          <p className="prose proposal-preview" tabIndex={0}>{analysis.letter}</p>
          <p className="muted small">Al aplicar la propuesta, solo se reemplazan el asunto y el cuerpo. El destinatario, la firma y los anexos se conservan.</p>
          <div className="action-row">
            <button type="button" className="button primary" disabled={locked || matchesProposal} onClick={applyProposal}>Aplicar propuesta</button>
            <button type="button" className="button outline" disabled={locked} onClick={() => setShowProposal(false)}>Cerrar vista previa</button>
          </div>
        </div>}
      </div> : <p className="muted small">Genera el análisis desde Dictamen para crear propuestas de respuesta.</p>}
      <dl className="facts ficha-facts"><Datum title="Número del acto" value={record.act}/><Datum title="Destinatario en Word" value={letterRecipient(record)}/></dl>
      <div className="fields">
        {field('city', 'Ciudad de expedición del escrito', { maxLength: 100, placeholder: 'Ej. Bogotá D.C.' })}
        {field('clientNit', 'NIT del interesado (opcional)', { maxLength: 60, placeholder: 'Ej. 900.123.456-7' })}
      </div>
      {field('letterOffice', 'Corregir dependencia destinataria (si hace falta)', { maxLength: 240,
        placeholder: 'Dirección seccional, división o grupo', hint: 'Escribe el nombre tal como figura en el acto. Si dejas este campo vacío, se usa la dependencia extraída del PDF.' })}
      {field('subject', 'Asunto', { maxLength: 250 })}
      <Label title="Cuerpo del escrito" hint="Separa los párrafos con una línea en blanco. Usa títulos como «I. HECHOS Y ANTECEDENTES» para que aparezcan en negrita al copiar o descargar. Resuelve todo marcador [PENDIENTE: …] antes de presentar."><textarea ref={bodyInput} rows="18" value={record.body} disabled={locked} maxLength={60000} onChange={(event) => assign({ body: event.target.value })}/></Label>
      <button className="button outline" type="button" disabled={locked || !record.body.trim()} onClick={copyBody}><Copy size={16}/> Copiar cuerpo para Word</button>
      {copyNotice && <p className="notice" role="status">{copyNotice}</p>}
      <div className="fields">
        {field('signer', 'Nombre del firmante', { maxLength: 180 })}
        {field('signerId', 'Cédula / T.P. (opcional)', { maxLength: 80, placeholder: 'Ej. C.C. ... / T.P. ...' })}
        {field('capacity', 'Calidad en la que actúa', { maxLength: 200, placeholder: 'Ej. Representante legal' })}
      </div>
      {field('contact', 'Datos de contacto para notificaciones', { maxLength: 350 })}
      <Label title="Anexos" hint="Relaciona los anexos que acompañarán el envío."><textarea rows="4" value={record.attachments} disabled={locked} maxLength={4000} onChange={(event) => assign({ attachments: event.target.value })}/></Label>
      <label className="check-line"><input type="checkbox" checked={record.reviewed} disabled={locked} onChange={(event) => assign({ reviewed: event.target.checked })}/> He revisado la respuesta y sus fundamentos jurídicos. Apruebo la versión para firma.</label>
      {entry.record.body.trim() && !dirty ? <a className="button primary" href={`/api/cases/${entry.id}/word`} download><ArrowDownToLine size={17}/> {entry.record.reviewed ? 'Descargar Respuesta Word (.docx)' : 'Descargar borrador Word (.docx)'}</a> : <>
        <p className="muted small">Guarda el cuerpo del escrito para habilitar el vínculo de descarga (.docx).</p>
        {dirty && record.body.trim() && <button type="button" className="button primary" disabled={locked} onClick={save}><Check size={17}/> {saving ? 'Guardando…' : 'Guardar para descargar'}</button>}
      </>}
    </Section>}

    {tab === 3 && <>
      <Section icon={GitBranch} title="Evaluación post-respuesta y árbol de escenarios" subtitle="Analiza el proceso general a partir de la objeción, recurso o memorial preparado/radicado, el plazo de la DIAN y los caminos posibles.">
        {!analysis ? (
          <p className="muted">Primero genera el análisis del acto administrativo en la pestaña <strong>Dictamen</strong> para activar el seguimiento post-respuesta.</p>
        ) : (
          <div className="stack">
            <div className="action-row">
              <button type="button" className="button outline" disabled={locked} onClick={() => setSubmittedText(record.body || analysis.letter || '')}>
                Cargar texto actual de Respuesta Word / Propuesta
              </button>
            </div>
            <div className="fields">
              <Label title="Fecha de presentación o radicación (real o proyectada)" hint="Permite proyectar el reloj de decisión de la DIAN o de suspensión en Procuraduría.">
                <input type="date" disabled={locked} value={submittedDate} onChange={(e) => setSubmittedDate(e.target.value)}/>
              </Label>
            </div>
            <Label title="Texto de la actuación, objeción, recurso o memorial presentado / proyectado" hint="Puedes usar el borrador sugerido por el sistema o pegar el memorial definitivo que radicaste.">
              <textarea rows="10" disabled={locked} maxLength={28000} value={submittedText} onChange={(e) => setSubmittedText(e.target.value)} placeholder="Pega aquí el memorial de constancias, objeción, recurso de reconsideración o solicitud de conciliación…"/>
            </Label>
            <label className="check-line">
              <input type="checkbox" checked={postConsent} disabled={locked} onChange={(e) => setPostConsent(e.target.checked)}/> Confirmo el procesamiento del escrito y del expediente para proyectar plazos y escenarios procesales.
            </label>
            <button type="button" className="button primary" disabled={locked || !postConsent || dirty || submittedText.trim().length < 30} onClick={runPostResponse}>
              <Sparkles size={17}/> {postResponse ? 'Actualizar análisis de escenarios' : 'Analizar proceso general y escenarios'}
            </button>
            {dirty && <p className="unsaved">Guarda primero tus cambios pendientes arriba a la derecha antes de ejecutar esta evaluación.</p>}
          </div>
        )}
      </Section>

      {postResponse && (
        <>
          <Section icon={Scale} title="Diagnóstico procesal y control de términos" subtitle={`Evaluado el ${formatDate(postResponse.analyzedAt)}${postResponse.submittedDate ? ` · Fecha base del escrito: ${formatDate(postResponse.submittedDate)}` : ''}.`}>
            <h3>Estado general del proceso frente al escrito</h3>
            <p className="prose">{postResponse.stageSummary}</p>
            <div className="term-grid" style={{ marginTop: '14px' }}>
              <div className="term-box stack">
                <h3>Plazo o régimen de actuación de la autoridad</h3>
                <p>{postResponse.dianTermAnalysis}</p>
              </div>
              <div className="term-box stack">
                <h3>Auditoría de Silencio Administrativo Positivo</h3>
                <p>{postResponse.positiveSilenceCheck}</p>
              </div>
            </div>
          </Section>

          <Section icon={Compass} title="Caminos posibles que puede tomar el caso" subtitle="Rutas jurídicas y actuaciones recomendadas según la respuesta o hallazgos de la autoridad.">
            <ol className="roadmap">
              {postResponse.paths.map((item, idx) => (
                <li key={idx}>
                  <p className="roadmap-kicker">Escenario {String(idx + 1).padStart(2, '0')}</p>
                  <h3>{item.scenario}</h3>
                  <p className="muted">{item.likelihoodNote}</p>
                  <p>{item.nextAction}</p>
                  <dl>
                    <div><dt>Plazo y entidad competente</dt><dd>{item.termAndEntity}</dd></div>
                  </dl>
                </li>
              ))}
            </ol>
            {postResponse.urgentPrecautions?.length > 0 && (
              <div style={{ marginTop: '16px' }}>
                <h3>Precauciones urgentes de protección patrimonial y probatoria</h3>
                <ul className="checklist">
                  {postResponse.urgentPrecautions.map((prec, idx) => <li key={idx}>{prec}</li>)}
                </ul>
              </div>
            )}
          </Section>
        </>
      )}
    </>}

    {previewPdf && <PdfPreviewModal caseId={entry.id} index={previewPdf.index} name={previewPdf.name} close={() => setPreviewPdf(null)}/>}
  </div>;
}
// FIN DE CASEEDITOR.JSX
