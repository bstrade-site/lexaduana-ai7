import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowUpRight, BookOpen, CalendarClock, Check, CircleAlert, Compass, Copy, Eye, FileCheck2, FileText, Files, GitBranch, Plus, Scale, Sparkles, Trash2, X } from 'lucide-react';
import { api, readAnalysis } from './api.js';
import { letterClipboardHtml, letterRecipient } from './letter-format.mjs';

const tabs = [
  [Files, 'Ficha del expediente'],
  [Scale, 'Dictamen'],
  [FileCheck2, 'Respuesta Word'],
  [GitBranch, 'Seguimiento y escenarios'],
];
const letterFields = new Set(['city', 'clientNit', 'letterOffice', 'subject', 'signer', 'signerId', 'capacity', 'contact', 'body', 'attachments']);
const editableFields = [...letterFields, 'responded', 'filed', 'radicado', 'outcome', 'exclusions', 'reviewed'];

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

function ProcedibilidadCard({ procedibilidad }) {
  if (!procedibilidad?.proceso) return null;
  const { proceso: proc, seccional: sec, fechasCalculadas: fechas } = procedibilidad;
  return (
    <Section icon={Compass} title="Procedibilidad, etapa siguiente y jurisdicción" subtitle={`Ruta procesal identificada según el tipo de acto (${proc.nombre}).`}>
      <dl className="facts ficha-facts">
        <Datum title="Etapa actual" value={proc.etapaActual}/>
        <Datum title="Actuación procedente ahora" value={proc.actuacionSiguiente} evidence={proc.normaBase}/>
        <Datum title="Requisito de procedibilidad" value={proc.requisitoProcedibilidad}/>
        <Datum title="Dependencia / Entidad competente" value={proc.entidadDestino}/>
      </dl>
      <div className="term-grid" style={{ marginTop: '14px' }}>
        <div className="term-box stack">
          <h3>Plazo normativo de actuación</h3>
          <p>{proc.usuarioPlazoTexto}</p>
          {fechas?.vencimientoActuacionUsuario && (
            <div className="term-result"><CalendarClock size={17}/><span>Límite estimado por norma: <strong>{formatDate(fechas.vencimientoActuacionUsuario)}</strong></span></div>
          )}
        </div>
        <div className="term-box stack">
          <h3>Control de Silencio Administrativo Positivo</h3>
          <p>{proc.dianPlazoTexto}</p>
          {fechas?.vencimientoMaximoDianSilencioPositivo && (
            <div className="term-result"><CalendarClock size={17}/><span>Límite estimado DIAN: <strong>{formatDate(fechas.vencimientoMaximoDianSilencioPositivo)}</strong></span></div>
          )}
          <p className="muted small">{proc.silencioPositivo}</p>
        </div>
      </div>
      {sec && (
        <dl className="facts ficha-facts" style={{ marginTop: '14px' }}>
          <Datum title="Procuraduría competente (Conciliación)" value={sec.procuraduria} evidence={`Traslado simultáneo obligatorio: ${sec.buzonJudicialDian}`}/>
          <Datum title="Juez Contencioso (menor cuantía)" value={sec.contenciosoMenorCuantia} evidence={sec.canalJudicial}/>
          <Datum title="Tribunal Contencioso (mayor cuantía)" value={sec.contenciosoMayorCuantia}/>
        </dl>
      )}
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
  const extraInput = useRef(null);
  const analysis = entry.analysis;
  const facts = analysis?.facts;
  const postResponse = analysis?.postResponse;
  const exclusions = Array.isArray(record.exclusions) ? record.exclusions : [];
  const dirty = editableFields.some((key) => {
    if (key === 'exclusions') return JSON.stringify(exclusions) !== JSON.stringify(entry.record.exclusions || []);
    return record[key] !== entry.record[key];
  });
  const locked = saving || uploadingExtra || Boolean(progress);
  const matchesProposal = analysis && record.body === analysis.letter.slice(0, 30000) && record.subject === analysis.subject.slice(0, 250);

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
  async function handleExtraPdfs(event) {
    const selectedFiles = [...(event.target.files || [])];
    event.target.value = '';
    if (!selectedFiles.length) return;
    setError('');
    setNotice('');
    setUploadingExtra(true);
    try {
      const form = new FormData();
      for (const f of selectedFiles) form.append('pdf', f);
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
      const payloadRecord = Object.fromEntries(editableFields.map((key) => [key, key === 'exclusions' ? exclusions : record[key]]));
      const next = await api(`/api/cases/${entry.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: entry.version, record: payloadRecord }),
      });
      setRecord(next.record);
      updated(next); setNotice('Cambios guardados.');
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
      else setNotice('Ficha actualizada y dictamen generado. Revisa la hoja de ruta, las fuentes y los plazos antes de actuar.');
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
    assign({ body: analysis.letter.slice(0, 30000), subject: analysis.subject.slice(0, 250) });
    setSubmittedText(analysis.letter.slice(0, 30000));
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
        {entry.files.length < 10 && (
          <div style={{ marginTop: '14px' }}>
            <input ref={extraInput} type="file" accept="application/pdf,.pdf" multiple style={{ display: 'none' }} onChange={handleExtraPdfs}/>
            <button type="button" className="button outline" disabled={locked} onClick={() => extraInput.current?.click()}>
              <Plus size={16}/> {uploadingExtra ? 'Subiendo soportes…' : 'Agregar PDF soporte al expediente'}
            </button>
          </div>
        )}
      </Section>

      <ProcedibilidadCard procedibilidad={entry.procedibilidad}/>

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
        <Label title="Resolución o resultado del expediente"><textarea rows="4" value={record.outcome} disabled={locked} maxLength={10000} onChange={(event) => assign({ outcome
