import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, CalendarClock, ChevronRight, CircleHelp, Compass, FileCheck2, FileText, FolderClosed, LayoutDashboard, Lock, LogOut, Plus, Scale, Search, Trash2, UploadCloud, Users, X } from 'lucide-react';
import { CaseEditor } from './CaseEditor.jsx';
import { api } from './api.js';

const official = 'https://normograma.dian.gov.co/dian/compilacion/docs/';
const references = [
  ['Ley 2586 de 2026', 'Régimen sancionatorio y de decomiso aduanero', `${official}ley_2586_2026.htm`],
  ['Decreto 1165 de 2019', 'Régimen de aduanas', `${official}decreto_1165_2019.htm`],
  ['Resolución DIAN 46 de 2019', 'Reglamentación del régimen aduanero', `${official}resolucion_dian_0046_2019.htm`],
  ['Decreto Ley 920 de 2023', 'Referencia histórica para revisar la transición', `${official}decreto_0920_2023.htm`],
];
const panels = [
  [LayoutDashboard, 'Resumen'],
  [FolderClosed, 'Expedientes'],
  [Compass, 'Procedibilidad'],
  [BookOpen, 'Fuentes normativas'],
];
const metrics = [
  ['all', 'Expedientes', FolderClosed, 'Actos en la plataforma'], ['clients', 'Clientes', Users, 'Con expedientes registrados'],
  ['review', 'En revisión', FileCheck2, 'Dictámenes por revisar'], ['filed', 'Radicados', CalendarClock, 'Con radicado registrado'],
];
const dateFormat = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'America/Bogota' });

function formatLongDate(value) {
  return value ? new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`)) : 'Ingresa fecha base para calcular';
}

function Modal({title, close, children}) {
  const dialog = useRef(null);
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);
  return <dialog ref={dialog} className="modal" aria-label={title} onCancel={(event) => { event.preventDefault(); close(); }}>
    <div className="modal-head"><h2>{title}</h2><button type="button" className="icon-button" onClick={close} aria-label="Cerrar"><X size={20}/></button></div>
    {children}
  </dialog>;
}

function GoogleGate({ clientId, onAuthenticated }) {
  const btnRef = useRef(null);
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    function renderGoogleButton() {
      if (cancelled || !window.google?.accounts?.id || !btnRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: clientId,
        auto_select: true,
        callback: async (response) => {
          setError('');
          setVerifying(true);
          try {
            const session = await api('/api/auth/google', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential: response.credential }),
            });
            onAuthenticated(session.email);
          } catch (failure) {
            setError(failure.message);
          } finally {
            setVerifying(false);
          }
        },
      });
      window.google.accounts.id.renderButton(btnRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        locale: 'es',
        width: 300,
      });
      return true;
    }

    if (!renderGoogleButton()) {
      const timer = setInterval(() => {
        if (renderGoogleButton()) clearInterval(timer);
      }, 250);
      return () => { cancelled = true; clearInterval(timer); };
    }
    return () => { cancelled = true; };
  }, [clientId, onAuthenticated]);

  return (
    <div className="shell" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '24px' }}>
      <section className="panel" style={{ maxWidth: '440px', width: '100%', padding: '36px 32px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }} className="brand-icon">
          <Scale size={28} strokeWidth={1.5}/>
        </div>
        <div className="eyebrow" style={{ justifyContent: 'center', marginBottom: '8px' }}><i/> CEXTAC BUSINESS GROUP</div>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '10px' }}>LexAduana Privado</h1>
        <p className="muted" style={{ marginBottom: '24px' }}>
          Acceso exclusivo sin contraseña mediante verificación de Google para la cuenta corporativa autorizada.
        </p>
        {!clientId ? (
          <p className="alert" role="alert">
            Falta configurar la variable <strong>GOOGLE_CLIENT_ID</strong> en el panel de Netlify.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
            <div ref={btnRef} style={{ minHeight: '44px' }}/>
            {verifying && <p className="muted">Verificando identidad corporativa…</p>}
          </div>
        )}
        {error && <p className="alert" role="alert" style={{ marginTop: '16px' }}>{error}</p>}
      </section>
    </div>
  );
}

function ProcedibilidadExplorer() {
  const [catalogo, setCatalogo] = useState([]);
  const [seccionales, setSeccionales] = useState([]);
  const [processId, setProcessId] = useState('acta_aprehension_ordinaria');
  const [seccionalId, setSeccionalId] = useState('cartagena');
  const [notificationDate, setNotificationDate] = useState('');
  const [responseFiledDate, setResponseFiledDate] = useState('');
  const [filterText, setFilterText] = useState('');
  const [resultado, setResultado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const queryString = new URLSearchParams({
    processId,
    seccionalId,
    notificationDate,
    responseFiledDate,
  }).toString();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(`/api/procedibilidad?${queryString}`)
      .then((data) => {
        if (!active) return;
        setCatalogo(data.catalogo || []);
        setSeccionales(data.seccionales || []);
        setResultado(data.resultado || null);
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [queryString]);

  const filteredCatalog = catalogo.filter((item) => {
    if (!filterText.trim()) return true;
    const q = filterText.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const target = `${item.nombre} ${item.actuacionSiguiente} ${item.etapaActual}`.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    return target.includes(q);
  });

  const proc = resultado?.proceso;
  const sec = resultado?.seccional;
  const fechas = resultado?.fechasCalculadas;
  const pdfUrl = `/api/procedibilidad/pdf?${queryString}`;

  return (
    <div className="stack">
      <section className="panel editor-section">
        <div className="editor-heading" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
            <span className="metric-icon"><Compass size={20}/></span>
            <div>
              <h2>Simulador de procedibilidad, plazos y competencia</h2>
              <p>Selecciona el acto administrativo y la seccional para verificar la actuación siguiente, términos legales, silencio administrativo positivo y jurisdicción contenciosa.</p>
            </div>
          </div>
          <a className="button primary" href={pdfUrl} download>
            <ArrowDownToLine size={17}/> Descargar PDF de Procedibilidad y Términos
          </a>
        </div>
        <div className="fields" style={{ marginTop: '12px' }}>
          <label>
            Filtrar por nombre de acto o etapa
            <input type="search" placeholder="Ej. aprehensión, reconsideración, REA…" value={filterText} onChange={(e) => {
              const val = e.target.value;
              setFilterText(val);
              const q = val.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
              const match = catalogo.find((c) => `${c.nombre} ${c.keywords?.join(' ') || ''}`.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().includes(q));
              if (match) setProcessId(match.id);
            }}/>
          </label>
          <label>
            Acto administrativo DIAN
            <select value={processId} onChange={(e) => setProcessId(e.target.value)} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d6d0c4', background: '#fff' }}>
              {(filteredCatalog.length ? filteredCatalog : catalogo).map((item) => (
                <option key={item.id} value={item.id}>{item.nombre}</option>
              ))}
            </select>
          </label>
          <label>
            Dirección Seccional DIAN
            <select value={seccionalId} onChange={(e) => setSeccionalId(e.target.value)} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d6d0c4', background: '#fff' }}>
              {seccionales.map((s) => (
                <option key={s.id} value={s.id}>{s.nombre}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="fields" style={{ marginTop: '12px' }}>
          <label>
            Fecha en que quedó surtida la notificación (opcional)
            <input type="date" value={notificationDate} onChange={(e) => setNotificationDate(e.target.value)}/>
            <small>Recuerda verificar el diferimiento de 5 días en notificación electrónica (art. 104 Ley 2586 de 2026).</small>
          </label>
          <label>
            Fecha de radicación de tu respuesta/recurso (opcional)
            <input type="date" value={responseFiledDate} onChange={(e) => setResponseFiledDate(e.target.value)}/>
            <small>Sirve para estimar el reloj máximo de decisión de la DIAN.</small>
          </label>
        </div>
        {error && <p className="alert" role="alert" style={{ marginTop: '12px' }}>{error}</p>}
      </section>

      {proc && (
        <>
          <section className="panel editor-section">
            <div className="editor-heading">
              <span className="metric-icon"><Scale size={20}/></span>
              <div>
                <h2>Ruta procesal para: {proc.nombre}</h2>
                <p>{loading ? 'Actualizando cálculo…' : proc.normaBase}</p>
              </div>
            </div>
            <dl className="facts ficha-facts">
              <div><dt>Etapa actual</dt><dd>{proc.etapaActual}</dd></div>
              <div><dt>Actuación que sigue</dt><dd><strong>{proc.actuacionSiguiente}</strong></dd></div>
              <div><dt>Requisito de procedibilidad</dt><dd>{proc.requisitoProcedibilidad}</dd></div>
              <div><dt>Dependencia / Entidad destino</dt><dd>{proc.entidadDestino}</dd></div>
            </dl>

            <div className="term-grid" style={{ marginTop: '16px' }}>
              <div className="term-box stack">
                <h3>Plazo del interesado para actuar</h3>
                <p><strong>{proc.usuarioPlazoTexto}</strong></p>
                <div className="term-result">
                  <CalendarClock size={17}/>
                  <span>Vencimiento estimado: <strong>{formatLongDate(fechas?.vencimientoActuacionUsuario)}</strong></span>
                </div>
              </div>
              <div className="term-box stack">
                <h3>Plazo de la autoridad y Silencio Positivo</h3>
                <p>{proc.dianPlazoTexto}</p>
                {fechas?.vencimientoMaximoDianSilencioPositivo && (
                  <div className="term-result">
                    <CalendarClock size={17}/>
                    <span>Límite estimado DIAN (sin pruebas): <strong>{formatLongDate(fechas.vencimientoMaximoDianSilencioPositivo)}</strong></span>
                  </div>
                )}
                <p className="muted small" style={{ marginTop: '6px' }}>{proc.silencioPositivo}</p>
              </div>
            </div>
          </section>

          {sec && (
            <section className="panel editor-section">
              <div className="editor-heading">
                <span className="metric-icon"><BookOpen size={20}/></span>
                <div>
                  <h2>Competencia territorial y canales: {sec.ciudad}</h2>
                  <p>{sec.nombre}</p>
                </div>
              </div>
              <dl className="facts ficha-facts">
                <div><dt>Sede administrativa DIAN</dt><dd>{sec.sedeDian}</dd></div>
                <div><dt>Conciliación Extrajudicial (Procuraduría)</dt><dd>{sec.procuraduria}</dd></div>
                <div><dt>Buzón de traslado previo judicial DIAN</dt><dd><strong>{sec.buzonJudicialDian}</strong><small>Art. 101 Ley 2220 de 2022: enviar copia simultánea antes de radicar en Procuraduría o Demanda.</small></dd></div>
                <div><dt>Contencioso Administrativo (1.ª instancia — menor cuantía)</dt><dd>{sec.contenciosoMenorCuantia}</dd></div>
                <div><dt>Contencioso Administrativo (1.ª instancia — mayor cuantía)</dt><dd>{sec.contenciosoMayorCuantia}</dd></div>
                <div><dt>Canal oficial de radicación judicial</dt><dd>{sec.canalJudicial}</dd></div>
              </dl>
              {proc.checklistEtapa?.length > 0 && (
                <div style={{ marginTop: '16px' }}>
                  <h3>Lista de verificación obligatoria en esta etapa</h3>
                  <ul className="checklist">
                    {proc.checklistEtapa.map((item, idx) => <li key={idx}>{item}</li>)}
                  </ul>
                </div>
              )}
              <div style={{ marginTop: '18px' }}>
                <a className="button outline" href={pdfUrl} download>
                  <ArrowDownToLine size={16}/> Descargar informe en PDF
                </a>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Intake({ close, created }) {
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function addIncomingFiles(incomingList) {
    const incoming = [...(incomingList || [])];
    if (!incoming.length) return;
    setError('');
    const nonPdf = incoming.some((file) => !/\.pdf$/i.test(file.name) && file.type !== 'application/pdf');
    const validPdfs = incoming.filter((file) => /\.pdf$/i.test(file.name) || file.type === 'application/pdf');
    if (nonPdf) {
      setError('Solo se admiten archivos en formato PDF.');
    }
    if (!validPdfs.length) return;

    setFiles((current) => {
      const existingKeys = new Set(current.map((f) => `${f.name}-${f.size}`));
      const uniqueNew = validPdfs.filter((f) => !existingKeys.has(`${f.name}-${f.size}`));
      const combined = [...current, ...uniqueNew];
      if (combined.length > 4) {
        setError('Puedes cargar hasta 4 PDF iniciales (luego podrás anexar hasta 10 dentro del expediente).');
        return combined.slice(0, 4);
      }
      if (combined.reduce((sum, f) => sum + f.size, 0) > 8 * 1024 * 1024) {
        setError('El tamaño total inicial supera los 8 MB. Quita algún soporte pesado y agrégalo después dentro de la ficha.');
      }
      return combined;
    });
  }

  function handleDragOver(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!busy && !dragging) setDragging(true);
  }

  function handleDragLeave(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setDragging(false);
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
    if (busy) return;
    addIncomingFiles(event.dataTransfer?.files);
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!files.length || files.length > 4 || files.some((file) => !/\.pdf$/i.test(file.name))) return setError('Adjunta entre uno y cuatro PDF.');
    if (files.reduce((sum, file) => sum + file.size, 0) > 8 * 1024 * 1024) return setError('El tamaño total no puede superar 8 MB.');
    const form = new FormData();
    for (const file of files) form.append('pdf', file);
    setBusy(true);
    try { created(await api('/api/cases', { method: 'POST', body: form })); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <Modal title="Nuevo expediente" close={() => { if (!busy) close(); }}>
    <p className="muted">Arrastra o selecciona primero el acto principal y luego sus soportes. La ficha se completa a partir de los PDF.</p>
    <p className="notice">Bóveda privada activa: solo tu cuenta autorizada tiene acceso a estos expedientes y PDF.</p>
    <form className="stack" onSubmit={submit}>
      <label
        className="upload"
        onDragEnter={handleDragOver}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={dragging ? {
          borderColor: '#9a5b32',
          backgroundColor: 'rgba(154, 91, 50, 0.08)',
          transform: 'scale(1.01)',
          transition: 'all 0.15s ease',
        } : undefined}
      >
        <UploadCloud size={23}/>
        <strong>{dragging ? 'Suelta los archivos PDF aquí' : 'Arrastra y suelta tus PDF aquí o haz clic para seleccionar'}</strong>
        <span>Hasta 4 PDF iniciales · 8 MB en total (puedes anexar hasta 10 dentro de la ficha)</span>
        <input
          type="file"
          accept="application/pdf,.pdf"
          multiple
          disabled={busy}
          onChange={(event) => {
            addIncomingFiles(event.target.files);
            event.target.value = '';
          }}
        />
      </label>
      {!!files.length && <ol className="file-preview">{files.map((file, index) => <li key={`${file.name}-${index}`}><FileText size={16}/><span>{index === 0 ? 'Acto principal' : `Soporte ${index}`}: {file.name}</span><button type="button" className="icon-button" disabled={busy} aria-label={`Quitar ${file.name}`} onClick={() => setFiles((items) => items.filter((_, itemIndex) => itemIndex !== index))}><X size={15}/></button></li>)}</ol>}
      <label className="check-line"><input type="checkbox" disabled={busy} required/> Confirmo que estoy autorizado a procesar estos PDF con el proveedor de IA.</label>
      {error && <p className="alert" role="alert">{error}</p>}
      <button className="button primary" disabled={busy}>{busy ? 'Guardando PDF…' : 'Crear y analizar expediente'} <ArrowRight size={17}/></button>
    </form>
  </Modal>;
}

function Status({item}) {
  const [variant, label] = item.filed ? ['done', 'Radicado'] : item.reviewed === 'true' ? ['done', 'Aprobado'] : item.analyzed ? ['review', 'En revisión'] : ['pending', 'Por analizar'];
  return <span className={`status ${variant}`}><i/>{label}</span>;
}

function DeleteCase({entry, dirty, close, deleted}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function remove(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      await api(`/api/cases/${entry.id}`, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version: entry.version }),
      });
      deleted();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <Modal title="¿Eliminar expediente?" close={() => { if (!busy) close(); }}>
    <p className="muted"><strong>{entry.client || 'Cliente por identificar'}{entry.record.act ? ` · ${entry.record.act}` : ''}</strong></p>
    <p className="muted">Se eliminarán la ficha, los documentos asociados, el dictamen y el escrito de este expediente. Esta acción no se puede deshacer.</p>
    {dirty && <p className="unsaved">También se perderán los cambios sin guardar.</p>}
    <form className="stack" onSubmit={remove}>
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="action-row"><button type="button" className="button outline" disabled={busy} onClick={close}>Cancelar</button><button type="submit" className="button danger" disabled={busy}><Trash2 size={17}/> {busy ? 'Eliminando…' : 'Eliminar definitivamente'}</button></div>
    </form>
  </Modal>;
}

export default function App() {
  const [authState, setAuthState] = useState({ checking: true, authenticated: false, email: null, googleClientId: '' });
  const [page, setPage] = useState('Resumen');
  const [modal, setModal] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [list, setList] = useState(null);
  const [listError, setListError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [openError, setOpenError] = useState('');
  const [opening, setOpening] = useState('');
  const [reload, setReload] = useState(0);
  const [deletion, setDeletion] = useState(null);
  const [registryNotice, setRegistryNotice] = useState('');

  useEffect(() => {
    api('/api/auth')
      .then((data) => setAuthState({ checking: false, authenticated: data.authenticated, email: data.email, googleClientId: data.googleClientId || '' }))
      .catch(() => setAuthState({ checking: false, authenticated: false, email: null, googleClientId: '' }));
  }, []);

  useEffect(() => {
    if (!authState.authenticated || page === 'Procedibilidad') return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true); setListError('');
      try {
        setList(await api(`/api/cases?search=${encodeURIComponent(search)}&offset=${offset}`, { signal: controller.signal }));
      } catch (failure) {
        if (failure.name !== 'AbortError') setListError(failure.message);
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 140);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [authState.authenticated, page, search, offset, reload]);

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    if (window.google?.accounts?.id) window.google.accounts.id.disableAutoSelect();
    setSelected(null);
    setList(null);
    setAuthState((prev) => ({ ...prev, authenticated: false, email: null }));
  }

  if (authState.checking) {
    return <div className="shell" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}><p className="muted">Verificando sesión privada…</p></div>;
  }

  if (!authState.authenticated) {
    return <GoogleGate clientId={authState.googleClientId} onAuthenticated={(email) => setAuthState((prev) => ({ ...prev, authenticated: true, email }))}/>;
  }

  function create() { setModal('new'); }
  function navigate(label) {
    if (label === 'Fuentes normativas') { setModal('sources'); return; }
    setSelected(null); setPage(label); setSearch(''); setOffset(0); setOpenError(''); setRegistryNotice('');
  }
  async function openCase(id) {
    setOpening(id); setOpenError(''); setRegistryNotice('');
    try { setSelected(await api(`/api/cases/${id}`)); setPage('Expedientes'); }
    catch (failure) { setOpenError(failure.message); }
    finally { setOpening(''); }
  }
  function updated(record) { setSelected((current) => current?.id === record.id ? record : current); setReload((value) => value + 1); }
  function deleted() {
    setDeletion(null); setSelected(null); setOffset(0); setList(null); setReload((value) => value + 1);
    setRegistryNotice('Expediente eliminado.');
  }

  return <div className="shell">
    <aside className="sidebar">
      <button className="brand" onClick={() => navigate('Resumen')} aria-label="LexAduana, inicio"><span className="brand-icon"><Scale size={23} strokeWidth={1.5}/></span><span><strong>LexAduana<span>.</span></strong><small>CEXTAC BUSINESS GROUP</small></span></button>
      <div className="rail-rule"/>
      <div className="nav-heading">ESPACIO DE TRABAJO</div>
      <nav aria-label="Navegación principal">{panels.map(([Icon, label]) => <button key={label} className={`nav-item ${page === label ? 'current' : ''}`} onClick={() => navigate(label)} aria-current={page === label ? 'page' : undefined}><Icon size={18}/><span>{label}</span>{page === label && <ChevronRight className="nav-arrow" size={14}/>}</button>)}</nav>
      <div className="rail-bottom">
        <button className="nav-item" onClick={() => setModal('help')}><CircleHelp size={17}/><span>Guía de uso</span></button>
        <button className="nav-item" onClick={logout}><LogOut size={17}/><span>Cerrar sesión</span></button>
      </div>
    </aside>
    <main>
      <header className="topbar"><div className="crumb"><span>Espacio de trabajo</span><ChevronRight size={14}/><strong>{page}</strong></div>
        <span className="access-mark"><Lock size={14}/> {authState.email}</span>
      </header>
      <div className="content">
        {openError && <div className="alert" role="alert">{openError}</div>}
        {registryNotice && !selected && <p className="notice" role="status">{registryNotice}</p>}
        {selected ? <CaseEditor key={selected.id} entry={selected} updated={updated} back={() => { setSelected(null); setReload((value) => value + 1); }} confirmDelete={(dirty) => setDeletion({ entry: selected, dirty })}/> : page === 'Procedibilidad' ? <>
          <div className="page-head">
            <div>
              <div className="eyebrow"><i/> MATRIZ PROCESAL ADUANERA · COLOMBIA</div>
              <h1>Procedibilidad y Términos</h1>
              <p>Consulta y descarga en PDF la ruta legal, términos, silencio administrativo positivo y juez competente por tipo de acto y seccional.</p>
            </div>
            <button className="button primary" onClick={create}><Plus size={19}/> Nuevo expediente</button>
          </div>
          <ProcedibilidadExplorer/>
        </> : <>
          <div className="page-head">
            <div><div className="eyebrow"><i/> GESTIÓN ADUANERA · COLOMBIA</div><h1>{page === 'Resumen' ? 'Panel de control' : 'Expedientes'}</h1><p>{page === 'Resumen' ? 'Gestiona actos, plazos y respuestas a la DIAN en un solo lugar.' : 'Consulta los actos registrados y encuentra su historial por cliente.'}</p></div>
            <button className="button primary" onClick={create}><Plus size={19}/> Nuevo expediente</button>
          </div>
          {page === 'Resumen' && <>
            <section className="hero" aria-labelledby="hero-title">
              <div className="hero-art" aria-hidden="true"/><div className="hero-copy"><div className="hero-kicker"><span/> CEXTAC BUSINESS GROUP</div><h2 id="hero-title">Defensa aduanera<br/>con <em>criterio jurídico.</em></h2><p>Del acto administrativo a la respuesta formal. Analiza documentos, contrasta la normativa y prepara el escrito para la DIAN.</p><div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}><button className="button hero-action" onClick={() => navigate('Expedientes')}>Consultar expedientes <ArrowUpRight size={17}/></button><button className="button hero-action" onClick={() => navigate('Procedibilidad')}>Ver procedibilidad y plazos <Compass size={17}/></button></div></div>
              <span className="hero-index" aria-hidden="true">CO <i/> DIAN</span>
            </section>
            <section aria-label="Indicadores de gestión" className="metrics">{metrics.map(([key, label, Icon, description]) => <div className="metric" key={key}><div className="metric-top"><span className="metric-icon"><Icon size={18}/></span><p>{label}</p></div><strong>{list?.totals[key] ?? '—'}</strong><small>{description}</small></div>)}</section>
          </>}
          <section className="panel registry" aria-labelledby="registry-title">
            <div className="section-head"><div><h2 id="registry-title">{page === 'Resumen' ? 'Expedientes recientes' : 'Registro de expedientes'}</h2><p>Actos administrativos, dictámenes y radicados por cliente.</p></div><label className="search"><Search size={17}/><input type="search" aria-label="Buscar por cliente o acto" placeholder="Buscar cliente o acto…" value={search} onChange={(event) => { setSearch(event.target.value); setOffset(0); }}/></label></div>
            {listError ? <div className="empty"><p role="alert">{listError}</p><button className="text-button" onClick={() => setReload((value) => value + 1)}>Reintentar</button></div> : !list?.items.length ? <div className="empty"><span><FolderClosed size={23}/></span><h3>{loading || !list ? 'Consultando expedientes…' : search ? 'No se encontraron expedientes' : 'Aún no hay expedientes'}</h3><p>{search ? 'Prueba con el nombre del cliente o el número de acto.' : 'Carga el primer acto de la DIAN para empezar.'}</p>{!loading && list && !search && <button className="text-button" onClick={create}>Crear expediente <ArrowRight size={16}/></button>}</div> : <>
              <div className="table-wrap"><table><thead><tr><th>Cliente</th><th>Acto administrativo</th><th>Estado</th><th>Actualización</th><th><span className="sr-only">Abrir</span></th></tr></thead><tbody>
                {list.items.map((item) => <tr key={item.id}><td><strong>{item.client || 'Cliente por identificar'}</strong></td><td>{item.type || 'Tipo por identificar'}<small>{item.act || 'Sin número registrado'}</small></td><td><Status item={item}/></td><td>{dateFormat.format(new Date(item.updatedAt))}</td><td><button className="icon-button" disabled={!!opening} onClick={() => openCase(item.id)} aria-label={`Abrir expediente: ${item.client || item.act || 'cliente por identificar'}`}><ArrowUpRight size={17}/></button></td></tr>)}
              </tbody></table></div>
              {(offset > 0 || list.more) && <div className="pagination"><button className="button outline" disabled={!offset || loading} onClick={() => setOffset(offset - 50)}><ArrowLeft size={16}/> Anteriores</button><button className="button outline" disabled={!list.more || loading} onClick={() => setOffset(offset + 50)}>Siguientes <ArrowRight size={16}/></button></div>}
            </>}
          </section>
          <footer className="footer"><span><Scale size={15}/> LexAduana · CEXTAC Business Group</span><button className="text-button" onClick={() => setModal('sources')}>Consultar fuentes oficiales <ArrowUpRight size={14}/></button></footer>
        </>}
      </div>
    </main>
    {deletion && <DeleteCase {...deletion} close={() => setDeletion(null)} deleted={deleted}/>}
    {modal === 'new' && <Intake close={() => setModal('')} created={(entry) => { setModal(''); setPage('Expedientes'); setSelected({ ...entry, analyzeOnOpen: true }); setReload((value) => value + 1); }}/>}
    {modal === 'sources' && <Modal title="Fuentes normativas" close={() => setModal('')}><p className="muted">El análisis consulta el Normograma DIAN. Contrasta las citas y la vigencia aplicable al caso antes de firmar.</p><div className="source-list">{references.map(([title, summary, url]) => <a key={url} href={url} target="_blank" rel="noreferrer"><BookOpen size={19}/><span><strong>{title}</strong><small>{summary}</small></span><ArrowUpRight size={17}/></a>)}</div></Modal>}
    {modal === 'help' && <Modal title="Guía de uso" close={() => setModal('')}><ol className="guide"><li><UploadCloud size={18}/><span><strong>Carga el acto principal.</strong> Arrastra o selecciona el PDF; la ficha se completa automáticamente.</span></li><li><Scale size={18}/><span><strong>Revisa el dictamen y la procedibilidad.</strong> Comprueba hechos, fuentes, silencio administrativo y descarga el PDF de términos.</span></li><li><ArrowDownToLine size={18}/><span><strong>Exporta la respuesta.</strong> Aprueba y descarga el Word para firmar y enviar externamente.</span></li><li><Compass size={18}/><span><strong>Evalúa escenarios post-respuesta.</strong> Usa la cuarta pestaña del expediente para proyectar el reloj de la DIAN y los caminos siguientes.</span></li></ol></Modal>}
  </div>;
}
// FIN DE APP.JSX
