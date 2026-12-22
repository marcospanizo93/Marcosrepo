{
const $ = s => document.querySelector(s), F = Logica.fmt, G = Guardado, main = $('#main'), hoja = $('#hoja');
const h = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fecha = (t, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(t).toLocaleDateString('es-ES', o);
const dia = t => new Date(t).toDateString(), plural = (n, u, v) => `${F(n)} ${n === 1 ? u : v}`;
const reloj = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const VISTAS = ['entrenar', 'rutinas', 'historial', 'progreso'], DISCOS = [25, 20, 15, 10, 5, 2.5, 1.25];
const ui = { edita: null, ej: null, rango: 90, sem: 0, ver: 60 };
let listo = false, pendiente = false;

// ---------- Datos ----------
const base = new Map(EJERCICIOS.map(([id, nombre, musculo, sec, material, sub]) => [id, { id, nombre, musculo, sec, material, sub }]));
const ejDe = x => base.get(x) || G.datos[x] || { id: x, nombre: 'Ejercicio desconocido', musculo: 'Core', sec: [], material: 'maquina', sub: 2.5 };
const todosEj = () => [...base.values(), ...G.lista('x')].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
const cfg = () => ({ barra: 20, discos: DISCOS, pc: null, sonido: true, meta: 3, ...G.uno('cfg') });
const sesiones = () => G.lista('s').sort((a, b) => b.ini - a.ini);
const rutinas = () => G.lista('r').sort((a, b) => a.o - b.o);
const act = () => G.uno('activa');
function guarda(id, o) { if (!G.poner(id, o)) avisa('No se pudo guardar: el navegador no tiene espacio o bloquea el almacenamiento.'); }
const guardaAct = a => guarda('activa', a);

const kgTxt = (ej, w) => ej.material === 'corporal' ? (w > 0 ? `+${F(w)} kg` : w < 0 ? `${F(w)} kg` : 'Sin lastre') : `${F(w)} kg`;
function serieTxt(ej, s) {
  if (ej.material === 'tiempo') return (s.w ? F(s.w) + ' kg × ' : '') + `${F(s.r)} s`;
  if (ej.material === 'corporal' && !s.w) return plural(s.r ?? 0, 'rep', 'reps');
  return s.w == null ? `Peso por elegir × ${F(s.r)}` : `${kgTxt(ej, s.w)} × ${F(s.r)}`;
}
const marcaTxt = m => m.uni === 'rm' ? `${F(m.v, 1)} kg` : m.uni === 's' ? `${F(m.v)} s` : plural(m.v, 'rep', 'reps');
const rangoTxt = (ej, p) => (p.lo === p.hi ? p.lo : `${p.lo}–${p.hi}`) + (ej.material === 'tiempo' ? ' s' : '');

// ---------- Barra con discos ----------
const PINTA = { 25: ['#c4202e', 27, 110, '#fff'], 20: ['#1f57c8', 24, 110, '#fff'], 15: ['#ffd21f', 21, 98, '#1d1b1a'], 10: ['#1d8a4b', 18, 84, '#fff'], 5: ['#f7f5f1', 15, 64, '#1d1b1a'], 2.5: ['#2b2927', 12, 52, '#fff'], 1.25: ['#a7adb3', 9, 40, '#1d1b1a'] };
function dibujaBarra(w, aviso) {
  const c = cfg(), d = w == null ? { lado: [], falta: 0 } : Logica.discos(w, c.barra, c.discos);
  const ancho = d.lado.reduce((a, p) => a + PINTA[p][1] + 2, 0), esc = Math.min(1, 236 / (ancho || 1));
  let x = 112, s = '';
  for (const p of d.lado) {
    const [col, a0, al, tx] = PINTA[p], a = a0 * esc, y = 58 - al / 2;
    s += `<rect x="${x}" y="${y}" width="${a}" height="${al}" rx="4" fill="${col}"/><rect x="${x + a * .72}" y="${y}" width="${a * .28}" height="${al}" rx="3" fill="#000" opacity=".2"/><rect x="${x + 1.5}" y="${y + 5}" width="2" height="${al - 10}" fill="#fff" opacity=".35"/>`;
    if (p >= 5 && a > 12) s += `<text x="${x + a * .42}" y="58" fill="${tx}">${p}</text>`;
    x += a + 2;
  }
  const txt = d.menos ? `Menos que la barra sola (${F(c.barra)} kg)` : d.lado.length ? `Por lado: ${d.lado.map(p => F(p)).join(' + ')}` : `Barra sola, ${F(c.barra)} kg`;
  return `<svg class="barra" viewBox="0 0 390 116" role="img" aria-label="${h(txt)}"><rect y="53" width="100" height="10" fill="#8d949a"/><rect y="53" width="100" height="3" fill="#dfe3e6"/><rect x="96" y="50" width="284" height="16" rx="2" fill="#9aa1a7"/><rect x="96" y="51" width="284" height="4" fill="#e8ebed"/><rect x="96" y="39" width="14" height="38" rx="3" fill="#737a80"/><rect x="98" y="39" width="4" height="38" fill="#b5bbc0"/>${s}</svg>
  ${aviso === false ? '' : `<p><b>${txt}</b>${d.falta ? `. Faltan ${F(d.falta)} kg que no salen con tus discos` : ''}</p>`}`;
}

// ---------- Entrenar ----------
const plan = p => ({ x: p.x, n: p.n, lo: p.lo, hi: p.hi, sub: p.sub });
function ejSesion(p, ses = sesiones()) {
  const s = Logica.sugerir(plan(p), ejDe(p.x), ses);
  return { x: p.x, n: p.n, lo: p.lo, hi: p.hi, desc: p.desc, sub: p.sub, nota: '', tipo: s.tipo, texto: s.texto, sets: s.reps.map(r => ({ w: s.w, r })) };
}
const planNuevo = x => { const j = ejDe(x), t = j.material === 'tiempo'; return { x, n: 3, lo: t ? 30 : 8, hi: t ? 60 : 12, desc: 90, sub: j.sub }; };

function empezar(r) {
  const ses = sesiones();
  guardaAct({ k: 'a', id: nid('s'), rid: r?.id || null, nombre: r?.nombre || 'Entreno libre', ini: Date.now(), pc: cfg().pc, ej: (r?.ej || []).map(p => ejSesion(p, ses)), cur: [0, 0], pausa: null });
  sonidoListo(); despierta(); pinta(); scrollTo(0, 0);
  if (!r) elegir(anadirASesion);
}

function vistaHoy() {
  const rs = rutinas(), ses = sesiones(), c = cfg();
  if (!rs.length) return `<section class="tarima"><div class="duo"><div><h2>Elige un programa y empieza hoy</h2><p style="margin-top:10px">Te digo qué peso poner, cuento los descansos y guardo cada serie. Luego puedes cambiar cualquier ejercicio.</p></div><div>${dibujaBarra(127.5 + 20, false)}</div></div></section>
    <section class="zona"><div class="progs">${progsHtml()}</div><p><button data-a="rut-nueva">Crear mi propia rutina</button> <button data-a="libre">Entreno libre</button></p></section>`;
  const r = rs.find(q => q.id === ui.hoy) || Logica.siguiente(rs, ses), items = r.ej.map(p => [p, ejDe(p.x), Logica.sugerir(plan(p), ejDe(p.x), ses)]);
  const pesa = items.find(i => i[1].material === 'barra');
  const l0 = Logica.lunes(Date.now()), dias = new Set(ses.map(s => dia(s.ini))), n = new Set(ses.filter(s => s.ini >= l0).map(s => dia(s.ini))).size;
  const sem = [...'LMXJVSD'].map((d, i) => { const t = new Date(l0); t.setDate(t.getDate() + i); const si = dias.has(dia(t)); return `<span class="${si ? 'si' : ''} ${dia(t) === dia(Date.now()) ? 'hoy' : ''}" aria-label="${fecha(t, { weekday: 'long' })}${si ? ', entrenado' : ''}">${d}</span>`; }).join('');
  return `<section class="tarima"><div class="duo"><div><p class="sub">Hoy toca</p><h2>${h(r.nombre)}</h2>
    ${pesa ? dibujaBarra(pesa[2].w, false) + `<p><b>${h(pesa[1].nombre)}</b>${pesa[2].w == null ? '' : ', ' + F(pesa[2].w) + ' kg'}. ${h(pesa[2].texto)}</p>` : ''}
    <button class="pri hecha" id="b-empezar" data-a="empezar" data-id="${h(r.id)}" style="margin-top:14px" ${r.ej.length ? '' : 'disabled'}>Empezar entreno</button></div>
    <ul class="plan">${items.map(([p, j, s]) => `<li><b>${h(j.nombre)}</b><span class="sub">${p.n} × ${rangoTxt(j, p)}</span><strong>${s.w == null || j.material === 'tiempo' ? '' : kgTxt(j, s.w)}</strong></li>`).join('') || '<li>Esta rutina no tiene ejercicios. Añádelos en Rutinas.</li>'}</ul></div></section>
    <section class="zona"><div class="duo"><div><h3>Esta semana: ${n} de ${c.meta} entrenos</h3><div class="semana" style="margin-top:12px">${sem}</div></div>
    <div><h3>Hacer otra cosa</h3><div class="fila" style="margin-top:12px">${rs.filter(q => q !== r).map(q => `<button data-a="hoy" data-id="${h(q.id)}">${h(q.nombre)}</button>`).join('')}<button data-a="libre">Entreno libre</button></div></div></div></section>`;
}
const progsHtml = () => PROGRAMAS.map(p => `<button data-a="programa" data-id="${p.id}"><b>${p.nombre}</b><span>${p.dias} días por semana</span><span class="sub">${p.para}</span></button>`).join('');

function vistaSesion() { return `<div class="taller"><section class="tarima" id="panel"></section><section class="zona" id="lista"></section></div>`; }

function panel() {
  const a = act(), el = $('#panel'); if (!el || !a) return;
  const [i, j] = a.cur, e = a.ej[i], s = e?.sets[j];
  const cab = `<div class="fila"><p class="sub sep">${h(a.nombre)} · ${a.edita ? 'editando el ' + fecha(a.ini) : '<span id="crono"></span>'}</p><button class="txt" data-a="terminar">${a.edita ? 'Guardar cambios' : 'Terminar'}</button></div>`;
  if (!s) {
    el.innerHTML = cab + (a.ej.length ? `<h2>Todas las series hechas</h2><p style="margin:10px 0 16px">Añade otro ejercicio o cierra el entreno.</p><button class="pri hecha" data-a="terminar">${a.edita ? 'Guardar cambios' : 'Terminar entreno'}</button>` : `<h2>Añade tu primer ejercicio</h2><p style="margin:10px 0 16px">Verás aquí la serie en curso con sus botones.</p><button class="pri hecha" data-a="add-ej">Añadir ejercicio</button>`);
    return crono();
  }
  const ej = ejDe(e.x), t = ej.material === 'tiempo', calent = s.t === 'c', n = e.sets.filter(q => q.t !== 'c').indexOf(s) + 1;
  const ph = t ? 'Kilos' : ej.material === 'corporal' ? 'Lastre (− si es ayuda)' : ej.material === 'mancuernas' ? 'Kilos por mancuerna' : 'Kilos';
  el.innerHTML = cab + `<h2>${h(ej.nombre)}</h2>
  <p style="margin-top:6px">${calent ? 'Calentamiento' : `Serie ${n} de ${e.sets.filter(q => q.t !== 'c').length}, objetivo ${rangoTxt(ej, e)}${t ? '' : ' repeticiones'}`}</p>
  <div id="barra">${ej.material === 'barra' ? dibujaBarra(s.w) : ''}</div>
  <div class="mandos">
   <div class="paso"><button data-a="mas" data-c="w" data-n="-1" aria-label="Menos peso">−</button><div><input id="i-w" inputmode="decimal" autocomplete="off" placeholder="0" value="${s.w == null ? '' : F(s.w)}"><label for="i-w">${ph}</label></div><button data-a="mas" data-c="w" data-n="1" aria-label="Más peso">+</button></div>
   <div class="paso"><button data-a="mas" data-c="r" data-n="-1" aria-label="Menos ${t ? 'segundos' : 'repeticiones'}">−</button><div><input id="i-r" inputmode="numeric" autocomplete="off" placeholder="0" value="${s.r == null ? '' : F(s.r)}"><label for="i-r">${t ? 'Segundos' : 'Repeticiones'}</label></div><button data-a="mas" data-c="r" data-n="1" aria-label="Más ${t ? 'segundos' : 'repeticiones'}">+</button></div>
  </div>
  ${calent || t ? '' : `<div class="rir" role="group" aria-label="Repeticiones que te sobraban"><button class="txt" data-a="rir-ayuda">Me sobran</button>${[0, 1, 2, 3, 4].map(k => `<button data-a="rir" data-n="${k}" aria-pressed="${s.rir === k}">${k === 4 ? '4+' : k}</button>`).join('')}</div>`}
  ${s.d ? `<button class="hecha" data-a="desmarcar">Desmarcar serie</button>` : `<button class="pri hecha" id="b-hecha" data-a="hecha">Serie hecha</button>`}
  ${calent || !e.texto ? '' : `<p class="pista">${h(e.texto)}</p>`}`;
  crono();
}

function lista() {
  const a = act(), el = $('#lista'); if (!el || !a) return;
  const ses = sesiones().filter(s => s.id !== a.id && s.ini < a.ini);
  el.innerHTML = `<div>${a.ej.map((e, i) => {
    const ej = ejDe(e.x), hist = Logica.historial(ses, e.x), u = hist[hist.length - 1]; let n = 0;
    return `<section class="ej"><div class="fila"><h3 class="sep">${h(ej.nombre)}</h3><button data-a="menu-ej" data-i="${i}" aria-label="Opciones de ${h(ej.nombre)}">Opciones</button></div>
    <p class="sub">${u ? `${fecha(u.s.ini, { day: 'numeric', month: 'short' })}: ${u.sets.map(s => serieTxt(ej, s)).join(', ')}` : 'Sin registros anteriores'}</p>${u?.nota ? `<p class="sub">Nota: ${h(u.nota)}</p>` : ''}${e.nota ? `<p>${h(e.nota)}</p>` : ''}
    ${e.sets.map((s, j) => `<button class="serie ${s.d ? '' : 'no'} ${a.cur[0] === i && a.cur[1] === j ? 'act' : ''}" data-a="ir" data-i="${i}" data-j="${j}"><span>${s.t === 'c' ? 'C' : ++n}</span><b>${serieTxt(ej, s)}</b><span class="sub">${s.rir != null ? 'RIR ' + (s.rir === 4 ? '4+' : s.rir) : ''}</span><i class="${s.d ? 'si' : ''}" aria-label="${s.d ? 'hecha' : 'pendiente'}"></i></button>`).join('')}
    <div class="fila"><button class="txt" data-a="mas-serie" data-i="${i}">Añadir serie</button>${e.sets.some(s => s.t === 'c') || ej.material === 'corporal' || ej.material === 'tiempo' || e.sets.some(s => s.d) ? '' : `<button class="txt" data-a="calentar" data-i="${i}">Añadir calentamiento</button>`}</div></section>`;
  }).join('')}</div><div class="fila"><button data-a="add-ej">Añadir ejercicio</button><button class="txt" data-a="descartar">${a.edita ? 'Cancelar la edición' : 'Descartar entreno'}</button></div>`;
}
function siguienteSerie(a) {
  const [i, j] = a.cur, ord = [...a.ej.keys()]; ord.push(...ord.splice(0, i));
  for (const k of ord) { const m = a.ej[k].sets.findIndex((s, q) => !s.d && (k !== i || q > j)); if (m >= 0) return [k, m]; }
  const m = a.ej[i]?.sets.findIndex(s => !s.d) ?? -1; return m >= 0 ? [i, m] : [-1, -1];
}
function cambiaSerie(campo, v) {
  const a = act(), [i, j] = a.cur, e = a.ej[i], s = e?.sets[j]; if (!s) return;
  const antes = s[campo]; s[campo] = v;
  if (campo === 'w') { // el peso nuevo se arrastra a las series pendientes que tenían el mismo
    for (const q of e.sets.slice(j + 1)) if (!q.d && q.t === s.t && q.w === antes) q.w = v;
    if (ejDe(e.x).material === 'barra') $('#barra').innerHTML = dibujaBarra(v);
  }
  guardaAct(a); lista();
}
function quitaPausa(a) { a.pausa = null; }

// ---------- Descanso, sonido y pantalla encendida ----------
let audio = null, bloqueo = null, avisado = 0;
function sonidoListo() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} }
function pita() {
  try { navigator.vibrate?.([200, 100, 200]); } catch {}
  if (!cfg().sonido || !audio) return;
  for (const t of [0, .22, .44]) { const o = audio.createOscillator(), g = audio.createGain(), t0 = audio.currentTime + t; o.frequency.value = 880; g.gain.setValueAtTime(.25, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .18); o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + .2); }
}
async function despierta() { try { if (act() && !document.hidden && (!bloqueo || bloqueo.released)) bloqueo = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', despierta);
function crono() {
  const a = listo && act(), c = $('#crono'), d = $('#descanso');
  if (c && a) c.textContent = plural(Math.max(0, Math.floor((Date.now() - a.ini) / 60000)), 'minuto', 'minutos');
  const p = a && a.pausa, resto = p ? Math.ceil((p.fin - Date.now()) / 1000) : 0, ver = !!p && resto > -300;
  d.hidden = !ver; document.body.classList.toggle('pausa', ver); if (!ver) return;
  d.classList.toggle('fin', resto <= 0);
  $('#d-t').textContent = reloj(Math.max(0, resto)); $('#d-l').textContent = resto > 0 ? 'Descanso' : 'A por la siguiente';
  d.querySelector('[data-a=d-fin]').textContent = resto > 0 ? 'Saltar' : 'Cerrar';
  d.querySelector('.relleno').style.transform = `scaleX(${Math.max(0, Math.min(1, resto / p.tot))})`;
  if (resto <= 0 && avisado !== p.fin) { avisado = p.fin; if (resto > -5) pita(); }
}
setInterval(crono, 500);

// ---------- Rutinas ----------
function vistaRutinas() {
  const r = ui.edita && G.uno(ui.edita); if (r) return editor(r);
  const rs = rutinas();
  return `<section class="tarima"><h2>Rutinas</h2><p style="margin-top:8px">${rs.length ? 'Se siguen en este orden. Toca una para cambiarla.' : 'Todavía no tienes ninguna. Parte de un programa o crea la tuya.'}</p></section><section class="zona">
  ${rs.length ? `<ul class="lista">${rs.map(q => `<li><button data-a="rut-abrir" data-id="${h(q.id)}"><b>${h(q.nombre)}</b><span class="sub der">${plural(q.ej.length, 'ejercicio', 'ejercicios')}</span><span class="sub">${q.ej.map(p => h(ejDe(p.x).nombre)).join(', ')}</span></button></li>`).join('')}</ul>` : ''}
  <button data-a="rut-nueva">Crear rutina</button><h3>Añadir un programa</h3><div class="progs">${progsHtml()}</div></section>`;
}
function editor(r) {
  const c = (i, k, t, v) => `<div><input id="r-${i}-${k}" data-r="${k}" data-i="${i}" inputmode="decimal" autocomplete="off" value="${F(v)}"><label for="r-${i}-${k}">${t}</label></div>`;
  return `<section class="tarima"><button class="txt" data-a="rut-cerrar">Volver a rutinas</button><label for="r-nombre" class="sub" style="display:block">Nombre</label><input id="r-nombre" data-r="nombre" maxlength="60" value="${h(r.nombre)}" style="max-width:460px;background:var(--m-caja);font:700 25px/1 var(--num)"></section>
  <section class="zona"><p class="sub">Cuando completes todas las series con el máximo de repeticiones, el peso subirá lo que pongas en Subida.</p>
  <div>${r.ej.map((p, i) => { const j = ejDe(p.x), t = j.material === 'tiempo'; return `<section class="ej"><h3>${h(j.nombre)}</h3><div class="cinco">${c(i, 'n', 'Series', p.n)}${c(i, 'lo', t ? 'Mín. s' : 'Mín.', p.lo)}${c(i, 'hi', t ? 'Máx. s' : 'Máx.', p.hi)}${c(i, 'desc', 'Pausa s', p.desc)}${c(i, 'sub', 'Subida', p.sub)}</div>
  <div class="fila"><button class="txt" data-a="rut-mueve" data-i="${i}" data-n="-1" ${i ? '' : 'disabled'}>Subir</button><button class="txt" data-a="rut-mueve" data-i="${i}" data-n="1" ${i < r.ej.length - 1 ? '' : 'disabled'}>Bajar</button><button class="txt" data-a="rut-cambia" data-i="${i}">Cambiar</button><button class="txt" data-a="rut-quita" data-i="${i}">Quitar</button></div></section>`; }).join('') || '<p>Añade el primer ejercicio.</p>'}</div>
  <div class="fila"><button class="pri" data-a="rut-add">Añadir ejercicio</button><button data-a="rut-orden" data-n="-1">Ponerla antes</button><button data-a="rut-orden" data-n="1">Ponerla después</button><button class="txt" data-a="rut-borra">Borrar rutina</button></div></section>`;
}

// ---------- Historial ----------
function vistaHistorial() {
  const ses = sesiones();
  if (!ses.length) return vacio('Historial', 'Aquí quedará cada entreno con sus series, kilos y récords.');
  let mes = '';
  return `<section class="tarima"><h2>${plural(ses.length, 'entreno guardado', 'entrenos guardados')}</h2><p style="margin-top:8px">Desde el ${fecha(ses[ses.length - 1].ini, { day: 'numeric', month: 'long', year: 'numeric' })}</p></section><section class="zona"><ul class="lista" id="l-hist">${ses.slice(0, ui.ver).map(s => {
    const m = fecha(s.ini, { month: 'long', year: 'numeric' }), cab = m !== mes ? `<li style="border:0;padding-top:16px"><h3>${m[0].toUpperCase() + m.slice(1)}</h3></li>` : ''; mes = m;
    const rec = Logica.records(s, ses, ejDe).length;
    return cab + `<li><button data-a="ver" data-id="${h(s.id)}"><b>${h(s.nombre)}</b><span class="der">${fecha(s.ini)}</span><span class="sub">${resumen(s)}</span><span class="der rec">${rec ? plural(rec, 'récord', 'récords') : ''}</span></button></li>`;
  }).join('')}</ul>${ses.length > ui.ver ? '<button data-a="ver-mas">Ver más antiguos</button>' : ''}</section>`;
}
const resumen = s => `${Math.max(1, Math.round((s.fin - s.ini) / 60000))} min, ${plural(Logica.nSeries(s), 'serie', 'series')}, ${F(Logica.tonelaje(s, ejDe), 0)} kg movidos`;
const vacio = (t, p) => `<section class="tarima"><div class="duo"><div><h2>${t}</h2><p style="margin:8px 0 16px">${p}</p><button class="pri" data-a="ir-entrenar">Ir a entrenar</button></div><div>${dibujaBarra(cfg().barra, false)}</div></div></section>`;
addEventListener('claude:export', e => { if ($('#l-hist')) e.detail.setRows('#l-hist', sesiones().map(s => ({ Fecha: fecha(s.ini, { dateStyle: 'medium' }), Entreno: s.nombre, Resumen: resumen(s), Series: s.ej.map(x => ejDe(x.x).nombre + ': ' + Logica.efectivas(x).map(q => serieTxt(ejDe(x.x), q)).join(', ')).join('; ') }))); });
function detalle(id) {
  const s = G.uno(id); if (!s) return; const rec = Logica.records(s, sesiones(), ejDe);
  abre(s.nombre, `<p>${fecha(s.ini, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}<br><span class="sub">${resumen(s)}</span></p>${recHtml(rec)}
  ${s.ej.map(e => { const ej = ejDe(e.x); return `<div><h3>${h(ej.nombre)}</h3><p>${e.sets.map(q => serieTxt(ej, q) + (q.t === 'c' ? ' (cal.)' : q.rir != null ? ` RIR ${q.rir === 4 ? '4+' : q.rir}` : '')).join(', ')}</p>${e.nota ? `<p class="sub">${h(e.nota)}</p>` : ''}</div>`; }).join('')}
  <div class="fila"><button data-a="editar-s" data-id="${h(id)}">Editar</button><button class="txt" data-a="borrar-s" data-id="${h(id)}">Borrar entreno</button></div>`);
}
const recHtml = rec => rec.length ? `<ul>${rec.map(r => `<li><span class="rec">Récord</span> en ${h(ejDe(r.x).nombre)}: ${marcaTxt(r)}${r.uni === 'rm' ? ' de 1RM estimado' : ''} (antes ${marcaTxt({ ...r, v: r.antes })})</li>`).join('')}</ul>` : '';

// ---------- Progreso ----------
function serieDatos(x) {
  const ej = ejDe(x), hist = Logica.historial(sesiones(), x).map(k => ({ t: k.s.ini, ...Logica.marca(ej, k.sets, k.s.pc), n: k.sets.length }));
  const uni = hist.some(p => p.uni === 'rm') ? 'rm' : hist[0]?.uni; return hist.filter(p => p.uni === uni);
}
function vistaProgreso() {
  const ses = sesiones(); if (!ses.length) return vacio('Progreso', 'Con tu primer entreno empezará la gráfica de fuerza y el recuento de series por músculo.');
  const usos = {}; ses.forEach(s => s.ej.forEach(e => usos[e.x] = (usos[e.x] || 0) + 1));
  const xs = Object.keys(usos).sort((a, b) => usos[b] - usos[a] || (ejDe(a).material === 'barra' ? -1 : 1));
  if (!usos[ui.ej]) ui.ej = xs[0];
  const ej = ejDe(ui.ej), todo = serieDatos(ui.ej), pts = todo.filter(p => !ui.rango || p.t > Date.now() - ui.rango * 864e5), rm = todo[0]?.uni === 'rm';
  const mej = todo.reduce((a, p) => !a || p.v > a.v ? p : a, null), ult = pts[pts.length - 1], cam = pts.length > 1 ? ult.v - pts[0].v : null;
  const l0 = Logica.lunes(Date.now(), ui.sem), l1 = Logica.lunes(Date.now(), ui.sem + 1), vol = Logica.volumen(ses, l0, l1, ejDe), tope = Math.max(24, ...Object.values(vol));
  return `<section class="tarima"><h2>Progreso</h2><label for="p-ej" class="sub" style="display:block;margin-top:10px">Ejercicio</label><select id="p-ej" style="max-width:460px;background:var(--m-caja)">${xs.sort((a, b) => ejDe(a).nombre.localeCompare(ejDe(b).nombre, 'es')).map(x => `<option value="${h(x)}" ${x === ui.ej ? 'selected' : ''}>${h(ejDe(x).nombre)}</option>`).join('')}</select></section>
  <section class="zona"><div class="fila"><h3 class="sep">${rm ? '1RM estimado' : ej.material === 'tiempo' ? 'Segundos en la mejor serie' : 'Repeticiones en la mejor serie'}</h3><div class="seg">${[[90, '3 meses'], [365, '1 año'], [0, 'Todo']].map(([n, t]) => `<button data-a="rango" data-n="${n}" aria-pressed="${ui.rango === n}">${t}</button>`).join('')}</div></div>
  <dl class="cifras"><div><dt>Último</dt><dd>${ult ? marcaTxt(ult) : '–'}</dd></div><div><dt>Cambio en el periodo</dt><dd>${cam == null ? '–' : (cam > 0 ? '+' : '') + marcaTxt({ ...ult, v: cam })}</dd></div><div><dt>Mejor marca</dt><dd>${mej ? marcaTxt(mej) : '–'} <small class="sub">${mej ? fecha(mej.t, { day: 'numeric', month: 'short', year: '2-digit' }) : ''}</small></dd></div></dl>
  ${pts.length ? `<div class="graf"><svg id="graf" tabindex="0" role="img" aria-label="Evolución de ${h(ej.nombre)}. Usa las flechas para recorrer los puntos."></svg><div class="tip" id="tip" hidden></div></div>` : '<p class="sub">Sin entrenos de este ejercicio en el periodo.</p>'}
  ${rm && mej ? `<div><h3>Cargas que deberías poder mover</h3><p class="sub">Calculadas con tu mejor marca${ej.material === 'corporal' ? ', contando tu peso' : ''}. Son más fiables con series de 10 repeticiones o menos.</p><div class="scroll"><table><tr><th>Reps</th>${[1, 3, 5, 8, 10].map(r => `<th>${r}</th>`).join('')}</tr><tr><td>Kilos</td>${[1, 3, 5, 8, 10].map(r => `<td><b>${F(Logica.redondea(Logica.pesoPara(mej.v, r), ej.material === 'barra' ? 2.5 : 1))}</b></td>`).join('')}</tr></table></div></div>` : ''}
  <details><summary>Ver los datos en tabla</summary><div class="scroll"><table><thead><tr><th>Fecha</th><th>Mejor serie</th><th>${rm ? '1RM est.' : 'Marca'}</th><th>Series</th></tr></thead><tbody>${[...pts].reverse().map(p => `<tr><td>${fecha(p.t, { day: 'numeric', month: 'short', year: '2-digit' })}</td><td>${serieTxt(ej, p.set)}</td><td>${marcaTxt(p)}</td><td>${p.n}</td></tr>`).join('')}</tbody></table></div></details>
  <div class="fila" style="margin-top:36px"><div class="sep"><h3>Series por músculo</h3><p class="sub">${ui.sem === 0 ? 'Esta semana' : `Semana del ${fecha(l0, { day: 'numeric', month: 'long' })}`}</p></div><div class="fila"><button data-a="sem" data-n="-1">Anterior</button><button data-a="sem" data-n="1" ${ui.sem ? '' : 'disabled'}>Siguiente</button></div></div>
  <ul class="mus" style="--zw:${10 / tope * 100}%;--z0:${(10 / tope * 100) / (100 - 10 / tope * 100) * 100}%">${MUSCULOS.map(m => `<li><span>${m}</span><div title="${m}: ${F(vol[m] || 0)} series"><i style="width:${(vol[m] || 0) / tope * 100}%"></i></div><b>${F(vol[m] || 0, 1)}</b></li>`).join('')}</ul>
  <p class="sub">La franja marca de 10 a 20 series semanales, una orientación habitual para ganar músculo. Los músculos que ayudan cuentan media serie.</p></section>`;
}
function grafica() {
  const svg = $('#graf'); if (!svg) return;
  const pts = serieDatos(ui.ej).filter(p => !ui.rango || p.t > Date.now() - ui.rango * 864e5); if (!pts.length) return;
  const W = svg.clientWidth, H = 240, L = 40, R = 18, T = 26, B = 26, vs = pts.map(p => p.v), a = Math.min(...vs), b = Math.max(...vs);
  const paso = [1, 2, 5, 10, 20, 25, 50, 100, 200].find(q => (b - a) / q <= 3) || 500; let y0 = Math.floor(a / paso) * paso, y1 = Math.ceil(b / paso) * paso; if (y0 === y1) { y0 = Math.max(0, y0 - paso); y1 += paso; }
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t, X = t => t1 === t0 ? (L + W - R) / 2 : L + (t - t0) / (t1 - t0) * (W - L - R), Y = v => H - B - (v - y0) / (y1 - y0) * (H - T - B);
  let s = ''; for (let v = y0; v <= y1 + 1e-6; v += paso) s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--raya)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${F(v)}</text>`;
  const ft = t => fecha(t, { day: 'numeric', month: 'short' }), P = pts.map(p => `${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`), u = pts[pts.length - 1];
  s += t1 === t0 ? `<text x="${X(t0)}" y="${H - 6}" text-anchor="middle">${ft(t0)}</text>` : `<text x="${L}" y="${H - 6}">${ft(t0)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${ft(t1)}</text>`;
  s += `<line id="cruz" y1="${T}" y2="${H - B}" stroke="var(--sub)" visibility="hidden"/><polyline points="${P.join(' ')}" fill="none" stroke="var(--dato)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  s += pts.length <= 40 ? pts.map(p => `<circle cx="${X(p.t)}" cy="${Y(p.v)}" r="4" fill="var(--dato)" stroke="var(--bg)" stroke-width="2"/>`).join('') : '';
  s += `<circle id="pto" cx="${X(u.t)}" cy="${Y(u.v)}" r="6" fill="var(--dato)" stroke="var(--bg)" stroke-width="2"/>`;
  svg.innerHTML = s;
  let k = pts.length - 1; const tip = $('#tip'), cruz = $('#cruz'), pto = $('#pto');
  const ver = i => { k = i; const p = pts[i], x = X(p.t); cruz.setAttribute('x1', x); cruz.setAttribute('x2', x); cruz.setAttribute('visibility', 'visible'); pto.setAttribute('cx', x); pto.setAttribute('cy', Y(p.v)); const f = document.createElement('b'); f.textContent = marcaTxt(p); tip.replaceChildren(f, `${serieTxt(ejDe(ui.ej), p.set)}, ${ft(p.t)}`); tip.hidden = false; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x - tip.offsetWidth / 2)) + 'px'; };
  const fuera = () => { tip.hidden = true; cruz.setAttribute('visibility', 'hidden'); pto.setAttribute('cx', X(u.t)); pto.setAttribute('cy', Y(u.v)); };
  svg.onpointermove = svg.onpointerdown = e => { const x = e.clientX - svg.getBoundingClientRect().left; ver(pts.reduce((m, p, i) => Math.abs(X(p.t) - x) < Math.abs(X(pts[m].t) - x) ? i : m, 0)); };
  svg.onpointerleave = svg.onblur = fuera; svg.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); ver(Math.max(0, Math.min(pts.length - 1, tip.hidden ? k : k + d))); } };
}
const roGraf = new ResizeObserver(() => grafica());

// ---------- Hojas (diálogos) ----------
function abre(t, html) { $('#h-t').textContent = t; $('#h-c').innerHTML = html; if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; }
const cierra = () => { if (hoja.open) hoja.close(); };
hoja.addEventListener('click', e => { if (e.target === hoja) cierra(); });
hoja.addEventListener('close', () => { if (pendiente) pinta(); });
let tAviso; function avisa(t, deshacer) { const a = $('#aviso'); a.replaceChildren(t); if (deshacer) { const b = document.createElement('button'); b.textContent = 'Deshacer'; b.onclick = () => { deshacer(); a.hidePopover(); pinta(); }; a.append(b); } if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); clearTimeout(tAviso); tAviso = setTimeout(() => a.hidePopover(), deshacer ? 8000 : 4000); }

let alElegir = null; const filtro = { q: '', m: '' };
function elegir(fn, musculo = '') {
  alElegir = fn; filtro.q = ''; filtro.m = musculo;
  abre('Elegir ejercicio', `<div class="dos"><div><label for="e-q">Buscar</label><input id="e-q" type="search" autocomplete="off"></div><div><label for="e-m">Músculo</label><select id="e-m"><option value="">Todos</option>${MUSCULOS.map(m => `<option ${m === musculo ? 'selected' : ''}>${m}</option>`).join('')}</select></div></div><ul class="lista" id="e-l"></ul>
  <details><summary>Crear un ejercicio nuevo</summary><div class="ac"><div><label for="n-n">Nombre</label><input id="n-n" maxlength="60"></div><div class="dos"><div><label for="n-m">Músculo</label><select id="n-m">${MUSCULOS.map(m => `<option>${m}</option>`).join('')}</select></div><div><label for="n-t">Material</label><select id="n-t">${Object.entries(MATERIAL).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div></div><button class="pri" data-a="crear-ej">Crear y usar</button></div></details>`);
  listaEj();
}
const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function listaEj() {
  const q = llano(filtro.q).split(/\s+/), l = todosEj().filter(e => (!filtro.m || e.musculo === filtro.m) && q.every(p => llano(e.nombre + ' ' + e.musculo + ' ' + MATERIAL[e.material]).includes(p)));
  $('#e-l').innerHTML = l.map(e => `<li><button data-a="usa-ej" data-id="${h(e.id)}"><b>${h(e.nombre)}</b><span class="sub der">${h(e.musculo)}</span></button></li>`).join('') || '<li class="sub">Ninguno coincide. Puedes crearlo abajo.</li>';
}
function anadirASesion(x) {
  const a = act(); a.ej.push(ejSesion(planNuevo(x))); if (a.cur[0] < 0 || a.ej.length === 1) a.cur = [a.ej.length - 1, 0]; guardaAct(a); pinta();
}

function ajustes() {
  const c = cfg(), est = { cuenta: 'Guardado en tu cuenta. Lo verás en cualquier dispositivo donde abras esta página.', espera: 'Guardado en este dispositivo. Se subirá a tu cuenta cuando haya conexión.', local: 'Guardado solo en este navegador. Descarga una copia de vez en cuando.', lleno: 'Tu cuenta no admite más datos. Lo nuevo queda solo en este dispositivo.' }[G.estado];
  abre('Ajustes', `<p>${est}</p><div class="dos"><div><label for="c-barra">Peso de la barra (kg)</label><input id="c-barra" data-c="barra" inputmode="decimal" value="${F(c.barra)}"></div><div><label for="c-pc">Tu peso (kg)</label><input id="c-pc" data-c="pc" inputmode="decimal" placeholder="Opcional" value="${c.pc ? F(c.pc) : ''}"></div><div><label for="c-meta">Entrenos por semana</label><input id="c-meta" data-c="meta" inputmode="numeric" value="${c.meta}"></div></div><p class="sub">Tu peso solo se usa para calcular la fuerza en dominadas, fondos y similares.</p>
  <div><h3>Discos de tu gimnasio</h3><div class="discos">${DISCOS.map(d => `<label class="chk"><input type="checkbox" id="c-d${String(d).replace('.', '_')}" data-disco="${d}" ${c.discos.includes(d) ? 'checked' : ''}>${F(d)} kg</label>`).join('')}</div></div>
  <label class="chk"><input type="checkbox" id="c-son" data-son ${c.sonido ? 'checked' : ''}>Pitido al acabar el descanso</label>
  <div><h3>Tus datos</h3><div class="fila" style="margin-top:8px"><button data-a="copia">Descargar copia</button><button data-a="csv">Descargar CSV</button><button data-a="importar">Recuperar copia</button><input type="file" id="f-imp" accept=".json,application/json" hidden></div></div>`);
}
async function descarga(nombre, texto, tipo) {
  try {
    if (window.claude?.use) { const d = await window.claude.use('downloads'); if (d) await d.save({ filename: nombre, data: new Blob([texto], { type: tipo }) }); else { await navigator.clipboard.writeText(texto); avisa('Aquí no se puede descargar. Lo he copiado al portapapeles.'); } }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  } catch { avisa('No se ha descargado el archivo.'); }
}
const hoyTxt = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function csv() {
  const q = v => { let t = String(v ?? ''); if (/^[=+\-@]/.test(t) && !/^-?[\d,]+$/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; }, f = [['Fecha', 'Entreno', 'Ejercicio', 'Tipo', 'Peso kg', 'Repeticiones', 'Segundos', 'RIR', 'Nota']];
  for (const s of sesiones().reverse()) for (const e of s.ej) { const j = ejDe(e.x), t = j.material === 'tiempo'; for (const k of e.sets) f.push([new Date(s.ini).toLocaleDateString('es-ES'), s.nombre, j.nombre, k.t === 'c' ? 'Calentamiento' : 'Efectiva', String(k.w ?? '').replace('.', ','), t ? '' : k.r, t ? k.r : '', k.rir, e.nota]); }
  return '\ufeff' + f.map(l => l.map(q).join(';')).join('\r\n');
}
// Una copia ajena puede traer cualquier cosa: solo entra lo que tiene la forma esperada
function valido(id, r) {
  const n = v => v == null || Number.isFinite(v), t = v => typeof v === 'string', ejs = l => Array.isArray(l) && l.every(e => e && t(e.x));
  if (!/^[\w-]{1,80}$/.test(id) || !r || typeof r !== 'object' || r.del) return false;
  if (r.k === 's') return r.id === id && t(r.nombre) && Number.isFinite(r.ini) && Number.isFinite(r.fin) && n(r.pc) && ejs(r.ej) && r.ej.every(e => Array.isArray(e.sets) && e.sets.every(s => s && n(s.w) && Number.isFinite(s.r) && n(s.rir)));
  if (r.k === 'r') return r.id === id && t(r.nombre) && n(r.o) && ejs(r.ej) && r.ej.every(p => ['n', 'lo', 'hi', 'desc', 'sub'].every(c => Number.isFinite(p[c])) && p.n > 0 && p.n <= 20);
  if (r.k === 'x') return r.id === id && t(r.nombre) && MUSCULOS.includes(r.musculo) && Array.isArray(r.sec) && r.sec.every(m => MUSCULOS.includes(m)) && MATERIAL[r.material] && Number.isFinite(r.sub);
  return id === 'cfg' && r.k === 'c' && Number.isFinite(r.barra ?? 20) && n(r.pc) && n(r.meta) && (!r.discos || Array.isArray(r.discos) && r.discos.every(d => DISCOS.includes(d)));
}
async function importa(f) {
  try {
    const j = JSON.parse(await f.text()); if (j?.app !== 'cuaderno-de-fuerza') throw 0; let n = 0, mal = 0;
    for (const [id, r] of Object.entries(j.datos || {})) { if (id === 'activa' || r?.del) continue; if (!valido(id, r)) { mal++; continue; } if (!G.uno(id)) { guarda(id, r); n++; } }
    cierra(); pinta(); avisa((n ? `${plural(n, 'registro recuperado', 'registros recuperados')}.` : 'No había nada nuevo en la copia.') + (mal ? ` ${plural(mal, 'registro dañado omitido', 'registros dañados omitidos')}.` : ''));
  } catch { avisa('Ese archivo no es una copia de este cuaderno.'); }
}

function terminar(seguro) {
  const a = act(), hechas = a.ej.reduce((n, e) => n + e.sets.filter(s => s.d).length, 0), faltan = a.ej.reduce((n, e) => n + e.sets.filter(s => !s.d).length, 0);
  if (!hechas) return abre('No hay series hechas', `<p>Marca al menos una serie para guardar el entreno.</p><div class="fila"><button class="pri" data-a="cerrar">Seguir entrenando</button><button data-a="descartar">Descartar entreno</button></div>`);
  if (faltan && !seguro) return abre('¿Terminar ya?', `<p>${faltan === 1 ? 'Queda 1 serie sin marcar y no se guardará.' : `Quedan ${faltan} series sin marcar y no se guardarán.`}</p><div class="fila"><button class="pri" data-a="terminar-si">Terminar</button><button data-a="cerrar">Seguir entrenando</button></div>`);
  const ult = Math.max(...a.ej.flatMap(e => e.sets.map(s => s.d || 0))), fin = a.edita ? a.fin : Date.now() - ult < 18e5 ? Date.now() : ult;
  const s = { k: 's', id: a.id, rid: a.rid, nombre: a.nombre, ini: a.ini, fin, pc: a.pc ?? null, ej: a.ej.map(({ tipo, texto, ...e }) => ({ ...e, sets: e.sets.filter(q => q.d && q.r > 0) })).filter(e => e.sets.length) };
  if (!s.ej.length) return abre('No hay repeticiones', '<p>Las series marcadas tienen 0 repeticiones. Corrígelas antes de guardar.</p>');
  guarda(s.id, s); G.borrar('activa'); ui.hoy = null; try { bloqueo?.release(); } catch {}
  crono(); pinta(); scrollTo(0, 0);
  if (a.edita) return cierra(), avisa('Cambios guardados.');
  const rec = Logica.records(s, sesiones(), ejDe), prox = Logica.siguiente(rutinas(), sesiones());
  abre('Entreno guardado', `<dl class="cifras"><div><dt>Duración</dt><dd>${Math.max(1, Math.round((s.fin - s.ini) / 60000))} min</dd></div><div><dt>Series efectivas</dt><dd>${Logica.nSeries(s)}</dd></div><div><dt>Kilos movidos</dt><dd>${F(Logica.tonelaje(s, ejDe), 0)}</dd></div></dl>${recHtml(rec)}${prox ? `<p>El próximo día toca ${h(prox.nombre)}.</p>` : ''}<button class="pri" data-a="cerrar">Listo</button>`);
}

// ---------- Acciones ----------
const A = {
  cerrar: cierra, ajustes,
  hoy: b => { ui.hoy = b.id; pinta(); scrollTo(0, 0); },
  empezar: b => empezar(G.uno(b.id)), libre: () => empezar(null),
  'ir-entrenar': () => { location.hash = 'entrenar'; },
  programa(b) {
    const p = PROGRAMAS.find(q => q.id === b.id), rs = rutinas(); let o = rs.length ? rs[rs.length - 1].o + 1 : 1; const ids = [];
    for (const [nombre, l] of p.rutinas) { const id = nid('r'); ids.push(id); guarda(id, { k: 'r', id, nombre, o: o++, ej: l.map(([x, n, lo, hi, desc]) => ({ x, n, lo, hi, desc, sub: ejDe(x).sub })) }); }
    if (!rs.length) guarda('cfg', { k: 'c', ...cfg(), meta: p.dias });
    pinta(); scrollTo(0, 0); avisa(`${p.nombre} añadido.`, () => { ids.forEach(G.borrar); });
  },
  ir(b) { const a = act(); a.cur = [+b.i, +b.j]; guardaAct(a); panel(); lista(); if ($('#panel').getBoundingClientRect().top < -40) scrollTo({ top: 0 }); },
  mas(b) {
    const a = act(), e = a.ej[a.cur[0]], s = e.sets[a.cur[1]], ej = ejDe(e.x), n = +b.n; let v;
    if (b.c === 'w') { const p = e.sub || 2.5; v = s.w == null ? (ej.material === 'barra' ? cfg().barra : n > 0 ? p : 0) : Math.round((s.w + n * p) * 1000) / 1000; if (ej.material !== 'corporal') v = Math.max(0, v); }
    else v = Math.max(0, (s.r || 0) + n * (ej.material === 'tiempo' ? 5 : 1));
    $('#i-' + b.c).value = F(v); cambiaSerie(b.c, v);
  },
  rir(b, el) { const a = act(), s = a.ej[a.cur[0]].sets[a.cur[1]], v = s.rir === +b.n ? null : +b.n; cambiaSerie('rir', v); document.querySelectorAll('.rir [data-n]').forEach(q => q.setAttribute('aria-pressed', q === el && v != null)); },
  'rir-ayuda': () => abre('Repeticiones que te sobran', '<p>Al acabar la serie, ¿cuántas repeticiones más habrías podido hacer con buena técnica? Eso es el RIR. Es opcional.</p><p>Lo normal es acabar las series con 1 a 3 de margen. Si marcas 4+ en todas, el próximo día te propondré más peso.</p>'),
  hecha() {
    const a = act(), [i, j] = a.cur, e = a.ej[i], s = e.sets[j], ej = ejDe(e.x);
    if (s.w == null) { avisa('Pon primero el peso.'); return $('#i-w').focus(); }
    if (!(s.r > 0)) { avisa(ej.material === 'tiempo' ? 'Pon los segundos.' : 'Pon las repeticiones.'); return $('#i-r').focus(); }
    sonidoListo(); despierta(); s.d = Date.now(); a.cur = siguienteSerie(a);
    const tot = s.t === 'c' ? Math.min(60, e.desc) : e.desc; a.pausa = a.edita || a.cur[0] < 0 || !(tot > 0) ? null : { fin: Date.now() + tot * 1000, tot };
    guardaAct(a); panel(); lista(); crono(); if ($('#panel').getBoundingClientRect().top < -40) scrollTo({ top: 0 });
    if (s.t !== 'c') { // récord en el momento, frente a días anteriores y a las series de hoy
      const m = Logica.marca(ej, [s], a.pc), ant = [...Logica.historial(sesiones().filter(q => q.id !== a.id && q.ini < a.ini), e.x).map(k => Logica.marca(ej, k.sets, k.s.pc))]; const hoy = e.sets.filter(q => q !== s && q.d && q.t !== 'c').map(q => Logica.marca(ej, [q], a.pc));
      if (ant.some(k => k.uni === m.uni) && [...ant, ...hoy].every(k => k.uni !== m.uni || m.v > k.v + .01)) avisa(`Récord en ${ej.nombre}: ${marcaTxt(m)}${m.uni === 'rm' ? ' de 1RM estimado' : ''}`);
    }
  },
  desmarcar() { const a = act(), s = a.ej[a.cur[0]].sets[a.cur[1]]; delete s.d; quitaPausa(a); guardaAct(a); panel(); lista(); crono(); },
  'mas-serie'(b) { const a = act(), e = a.ej[+b.i], u = e.sets[e.sets.length - 1]; e.sets.push(u ? { w: u.w, r: u.r } : { w: null, r: e.lo }); if (a.cur[0] < 0) a.cur = [+b.i, e.sets.length - 1]; guardaAct(a); panel(); lista(); },
  calentar(b) {
    const a = act(), e = a.ej[+b.i], c = Logica.calentamiento(e.sets[0]?.w, ejDe(e.x).material, cfg().barra); if (!c.length) return avisa(e.sets[0]?.w ? 'Con ese peso no hace falta calentamiento aparte.' : 'Pon primero el peso de trabajo.');
    e.sets.unshift(...c.map(s => ({ ...s, t: 'c' }))); a.cur = [+b.i, 0]; guardaAct(a); panel(); lista(); scrollTo({ top: 0 });
  },
  'menu-ej'(b) {
    const a = act(), i = +b.i, e = a.ej[i];
    abre(ejDe(e.x).nombre, `<div><label for="m-nota">Nota (asiento, agarre, molestias)</label><input id="m-nota" data-nota="${i}" maxlength="200" value="${h(e.nota)}"></div><div><label for="m-desc">Descanso en segundos</label><input id="m-desc" data-desc="${i}" inputmode="numeric" value="${e.desc}"></div>
    <div class="ac"><button data-a="cambia-ej" data-i="${i}">Cambiar por otro ejercicio</button><button data-a="mueve-ej" data-i="${i}" data-n="-1" ${i ? '' : 'disabled'}>Hacerlo antes</button><button data-a="mueve-ej" data-i="${i}" data-n="1" ${i < a.ej.length - 1 ? '' : 'disabled'}>Hacerlo después</button><button data-a="quita-serie" data-i="${i}">Quitar la última serie</button><button data-a="quita-ej" data-i="${i}">Quitar ejercicio</button></div>`);
  },
  'cambia-ej'(b) { const i = +b.i; elegir(x => { const a = act(), v = a.ej[i], n = ejSesion({ ...planNuevo(x), n: Math.max(1, v.n || 3), ...(ejDe(x).material === 'tiempo' === (ejDe(v.x).material === 'tiempo') ? { lo: v.lo, hi: v.hi } : {}), desc: v.desc }); const hechas = v.sets.some(s => s.d); if (hechas) { v.sets = v.sets.filter(s => s.d); a.ej.splice(i + 1, 0, n); a.cur = [i + 1, 0]; } else { a.ej[i] = n; a.cur = [i, 0]; } guardaAct(a); pinta(); }, ejDe(act().ej[i].x).musculo); },
  'mueve-ej'(b) { const a = act(), i = +b.i, k = i + +b.n, c = a.ej[a.cur[0]]; [a.ej[i], a.ej[k]] = [a.ej[k], a.ej[i]]; if (c) a.cur[0] = a.ej.indexOf(c); guardaAct(a); cierra(); pinta(); },
  'quita-serie'(b) { const a = act(), i = +b.i; if (a.ej[i].sets.length < 2) return A['quita-ej'](b); quitar(a, () => { a.ej[i].sets.pop(); }, 'Serie quitada.'); },
  'quita-ej'(b) { const a = act(); quitar(a, () => a.ej.splice(+b.i, 1), 'Ejercicio quitado.'); },
  'add-ej': () => elegir(anadirASesion),
  terminar: () => terminar(false), 'terminar-si': () => terminar(true),
  descartar() { const a = act(); cierra(); G.borrar('activa'); crono(); pinta(); scrollTo(0, 0); avisa(a.edita ? 'Edición cancelada.' : 'Entreno descartado.', () => guardaAct({ ...a, pausa: null })); },
  'd-mas'(b) { const a = act(); a.pausa.fin = Math.max(Date.now(), a.pausa.fin) + b.n * 1000; a.pausa.tot = Math.max(a.pausa.tot, (a.pausa.fin - Date.now()) / 1000); guardaAct(a); crono(); },
  'd-fin'() { const a = act(); quitaPausa(a); guardaAct(a); crono(); },
  'usa-ej'(b) { const f = alElegir; cierra(); f?.(b.id); },
  'crear-ej'() { const nombre = $('#n-n').value.trim(); if (!nombre) return $('#n-n').focus(); const id = nid('x'), material = $('#n-t').value; guarda(id, { k: 'x', id, nombre, musculo: $('#n-m').value, sec: [], material, sub: { maquina: 5, mancuernas: 2 }[material] || 2.5 }); A['usa-ej']({ id }); },
  // rutinas
  'rut-abrir': b => { ui.edita = b.id; pinta(); scrollTo(0, 0); }, 'rut-cerrar': () => { ui.edita = null; pinta(); scrollTo(0, 0); },
  'rut-nueva'() { const id = nid('r'), rs = rutinas(); guarda(id, { k: 'r', id, nombre: 'Rutina ' + (rs.length + 1), o: rs.length ? rs[rs.length - 1].o + 1 : 1, ej: [] }); ui.edita = id; if (vista() === 'rutinas') pinta(); else location.hash = 'rutinas'; },
  'rut-add': () => elegir(x => cambiaRut(r => r.ej.push(planNuevo(x)))),
  'rut-cambia': b => elegir(x => cambiaRut(r => { const v = r.ej[+b.i], n = planNuevo(x); r.ej[+b.i] = ejDe(x).material === 'tiempo' === (ejDe(v.x).material === 'tiempo') ? { ...v, x, sub: n.sub } : n; }), ejDe(G.uno(ui.edita).ej[+b.i].x).musculo),
  'rut-mueve': b => cambiaRut(r => { const i = +b.i, k = i + +b.n; [r.ej[i], r.ej[k]] = [r.ej[k], r.ej[i]]; }),
  'rut-quita'(b) { const v = structuredClone(G.uno(ui.edita)); cambiaRut(r => r.ej.splice(+b.i, 1)); avisa('Ejercicio quitado.', () => guarda(v.id, v)); },
  'rut-orden'(b) { const rs = rutinas(), i = rs.findIndex(r => r.id === ui.edita), k = i + +b.n; if (!rs[k]) return avisa(k < 0 ? 'Ya es la primera.' : 'Ya es la última.'); [rs[i], rs[k]] = [rs[k], rs[i]]; rs.forEach((r, n) => { if (r.o !== n + 1) guarda(r.id, { ...r, o: n + 1 }); }); avisa(`Ahora es la número ${k + 1} de ${rs.length}.`); },
  'rut-borra'() { const v = G.uno(ui.edita); G.borrar(v.id); ui.edita = null; pinta(); scrollTo(0, 0); avisa('Rutina borrada.', () => guarda(v.id, { ...v })); },
  // historial y progreso
  ver: b => detalle(b.id), 'ver-mas': () => { ui.ver += 60; pinta(); },
  'editar-s'(b) { if (act()) return avisa('Termina antes el entreno en curso.'); const s = structuredClone(G.uno(b.id)); guardaAct({ ...s, k: 'a', edita: true, cur: [0, 0], pausa: null }); cierra(); location.hash = 'entrenar'; },
  'borrar-s'(b) { const s = G.uno(b.id); G.borrar(b.id); cierra(); pinta(); avisa('Entreno borrado.', () => guarda(s.id, { ...s })); },
  rango: b => { ui.rango = +b.n; pinta(); }, sem: b => { ui.sem = Math.min(0, ui.sem + +b.n); pinta(); },
  copia: () => descarga(`fuerza-${hoyTxt()}.json`, JSON.stringify({ app: 'cuaderno-de-fuerza', version: 1, datos: Object.fromEntries(Object.entries(G.datos).filter(([, r]) => !r.del)) }), 'application/json'),
  csv: () => descarga(`fuerza-${hoyTxt()}.csv`, csv(), 'text/csv'), importar: () => $('#f-imp').click()
};
function quitar(a, fn, txt) {
  const antes = structuredClone(a); fn(); const [i, j] = a.cur; if (!a.ej[i]?.sets[j] || a.ej[i].sets[j].d) { a.cur = [0, -1]; a.cur = a.ej.length ? siguienteSerie(a) : [-1, -1]; }
  guardaAct(a); cierra(); pinta(); avisa(txt, () => { if (act()?.id === antes.id) guardaAct(antes); });
}
function cambiaRut(fn) { const r = G.uno(ui.edita); fn(r); guarda(r.id, r); pinta(); }

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b.dataset, b); });
document.addEventListener('focusin', e => { if (e.target.matches('.paso input, .cinco input')) e.target.select(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input:not([type=checkbox])')) e.target.blur(); });
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset, v = Logica.num(t.value);
  if (t.id === 'i-w') cambiaSerie('w', v == null ? (['corporal', 'tiempo'].includes(ejDe(act().ej[act().cur[0]].x).material) ? 0 : null) : ejDe(act().ej[act().cur[0]].x).material === 'corporal' ? v : Math.max(0, v));
  else if (t.id === 'i-r') cambiaSerie('r', Math.max(0, Math.round(v || 0)));
  else if (t.id === 'e-q') { filtro.q = t.value; listaEj(); } else if (t.id === 'e-m') { filtro.m = t.value; listaEj(); }
  else if (d.nota) { const a = act(); a.ej[+d.nota].nota = t.value; guardaAct(a); lista(); }
  else if (d.desc) { if (v >= 0 && v != null) { const a = act(); a.ej[+d.desc].desc = Math.round(v); guardaAct(a); } }
  else if (d.r === 'nombre') { const r = G.uno(ui.edita); r.nombre = t.value.trim() || 'Rutina'; guarda(r.id, r); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset, v = Logica.num(t.value);
  if (t.id === 'p-ej') { ui.ej = t.value; pinta(); }
  else if (t.id === 'f-imp') { if (t.files[0]) importa(t.files[0]); t.value = ''; }
  else if (d.r && d.r !== 'nombre') { // límites con sentido, y mínimo nunca por encima del máximo
    const r = G.uno(ui.edita), p = r.ej[+d.i], lim = { n: [1, 20], lo: [1, 600], hi: [1, 600], desc: [0, 900], sub: [.25, 50] }[d.r];
    if (v != null) { p[d.r] = Math.min(lim[1], Math.max(lim[0], d.r === 'sub' ? v : Math.round(v))); if (d.r === 'lo' && p.hi < p.lo) p.hi = p.lo; if (d.r === 'hi' && p.lo > p.hi) p.lo = p.hi; guarda(r.id, r); }
    for (const k of ['n', 'lo', 'hi', 'desc', 'sub']) $(`#r-${d.i}-${k}`).value = F(p[k]);
  }
  else if (d.c || d.disco || 'son' in d) {
    const c = cfg(); if (d.c === 'barra' && v >= 0 && v != null) c.barra = v; if (d.c === 'pc') c.pc = v > 0 ? v : null; if (d.c === 'meta' && v >= 1) c.meta = Math.min(7, Math.round(v));
    if (d.disco) c.discos = DISCOS.filter(x => x === +d.disco ? t.checked : c.discos.includes(x)); if ('son' in d) c.sonido = t.checked;
    guarda('cfg', { ...c, k: 'c' }); if (d.c) t.value = c[d.c] == null ? '' : F(c[d.c]); pendiente = true;
  }
});

// ---------- Pintado ----------
const vista = () => { const v = location.hash.slice(1); return VISTAS.includes(v) ? v : 'entrenar'; };
function pinta() {
  if (!listo) return; pendiente = false; const v = vista(); roGraf.disconnect();
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (v === 'entrenar' && act()) { main.innerHTML = vistaSesion(); panel(); lista(); }
  else main.innerHTML = { entrenar: vistaHoy, rutinas: vistaRutinas, historial: vistaHistorial, progreso: vistaProgreso }[v]();
  if ($('#graf')) roGraf.observe($('#graf'));
}
const ocupado = () => hoja.open || document.activeElement?.matches('input,select');
addEventListener('hashchange', () => { if (vista() !== 'rutinas') ui.edita = null; cierra(); pinta(); scrollTo(0, 0); });
document.addEventListener('focusout', () => setTimeout(() => { if (pendiente && !ocupado()) pinta(); }));
G.abrir(() => { listo = true; pinta(); despierta(); }, () => { if (ocupado()) pendiente = true; else pinta(); });
}
