// Cálculos de entrenamiento. Sin pantalla ni guardado, para poder probarlos (node --test).
const Logica = {
  // "82,5" -> 82.5; vacío o inválido -> null
  num(t) { const s = String(t ?? '').trim().replace(',', '.').replace('−', '-'); if (!s) return null; const n = Number(s); return Number.isFinite(n) ? n : null; },
  fmt(n, d = 2) { return n == null ? '–' : n.toLocaleString('es-ES', { maximumFractionDigits: d }); },
  redondea(n, paso) { return Math.round(Math.round(n / paso) * paso * 1000) / 1000; },

  // 1RM estimado con la fórmula de Epley
  rm(peso, reps) { return peso > 0 && reps > 0 ? (reps === 1 ? peso : peso * (1 + reps / 30)) : 0; },
  pesoPara(rm, reps) { return reps === 1 ? rm : rm / (1 + reps / 30); },

  // Kilos movidos de verdad: en peso corporal se suma lo que pesas
  carga(ej, serie, corporal) { return ej.material === 'corporal' ? (corporal ? corporal + (serie.w || 0) : 0) : (serie.w || 0); },

  // Discos por lado, del más grande al más pequeño. falta = kg que no se pueden montar
  discos(total, barra, juego) {
    let resto = Math.round((total - barra) / 2 * 1000) / 1000; const lado = [];
    if (resto < 0) return { lado, falta: 0, menos: true };
    for (const d of [...juego].sort((a, b) => b - a)) while (resto >= d - 1e-6 && lado.length < 14) { lado.push(d); resto = Math.round((resto - d) * 1000) / 1000; }
    return { lado, falta: Math.round(resto * 2 * 1000) / 1000, menos: false };
  },

  calentamiento(peso, material, barra) {
    if (!(peso > 0)) return [];
    const pasos = material === 'barra' ? [[.4, 8], [.6, 5], [.8, 2]] : [[.5, 10], [.75, 5]];
    const out = material === 'barra' && peso > barra * 1.5 ? [{ w: barra, r: 10 }] : [];
    for (const [f, r] of pasos) {
      const w = Logica.redondea(peso * f, material === 'barra' ? 2.5 : 1), prev = out.length ? out[out.length - 1].w : 0;
      if (w > prev && w < peso && (material !== 'barra' || w >= barra)) out.push({ w, r });
    }
    return out;
  },

  efectivas(e) { return e.sets.filter(s => s.d && s.t !== 'c' && s.r > 0); },

  // Sesiones (antiguas primero) en las que se hizo el ejercicio x
  historial(sesiones, x) {
    const out = [];
    for (const s of [...sesiones].sort((a, b) => a.ini - b.ini)) {
      const es = s.ej.filter(e => e.x === x), sets = es.flatMap(Logica.efectivas);
      if (sets.length) out.push({ s, sets, nota: es.map(e => e.nota).filter(Boolean).join(' · ') });
    }
    return out;
  },

  // Doble progresión: primero repeticiones, después peso.
  // plan = {x, n, lo, hi, sub}; devuelve {w, reps, tipo, texto}
  sugerir(plan, ej, sesiones) {
    const F = Logica.fmt, h = Logica.historial(sesiones, plan.x), rep = f => Array.from({ length: plan.n }, (_, i) => f(i));
    if (!h.length) return { w: ['corporal', 'tiempo'].includes(ej.material) ? 0 : null, reps: rep(() => plan.lo), tipo: 'nuevo',
      texto: ej.material === 'tiempo' ? 'Primera vez: para antes de perder la postura.' : ej.material === 'corporal' ? 'Primera vez: deja 2 repeticiones sin hacer en cada serie.' : 'Primera vez: elige un peso con el que te sobren 2 repeticiones.' };
    const top = x => { const w = Math.max(...x.sets.map(s => s.w || 0)); return { w, sets: x.sets.filter(s => (s.w || 0) === w) }; };
    const u = top(h[h.length - 1]), prev = i => (u.sets[i] || u.sets[u.sets.length - 1]).r;
    if (ej.material === 'tiempo') return { w: u.w, reps: rep(i => prev(i) + 5), tipo: 'reps', texto: 'Aguanta 5 segundos más que la última vez.' };
    const media = t => t.sets.reduce((a, s) => a + s.r, 0) / t.sets.length;
    const kg = n => ej.material === 'corporal' ? (n > 0 ? F(n) + ' kg de lastre' : n < 0 ? F(-n) + ' kg de ayuda' : 'sin lastre') : F(n) + ' kg';
    const completas = u.sets.length >= plan.n && u.sets.every(s => s.r >= plan.hi);
    const conRir = u.sets.filter(s => s.rir != null);
    const facil = u.sets.length >= plan.n && conRir.length === u.sets.length && u.sets.every(s => s.r >= plan.lo && s.rir >= 4);
    if (completas || facil) {
      const w = Math.round((u.w + plan.sub) * 1000) / 1000;
      return { w, reps: rep(() => plan.lo), tipo: 'sube', texto: completas ? `Completaste ${plan.n} × ${plan.hi}: sube a ${kg(w)}.` : `Te sobraron 4 o más repeticiones: sube a ${kg(w)}.` };
    }
    if (h.length > 1 && u.w > 0) {
      const a = top(h[h.length - 2]);
      if (a.w === u.w && media(a) < plan.lo && media(u) < plan.lo) {
        const w = Math.max(0, Math.min(u.w - plan.sub, Logica.redondea(u.w * .9, plan.sub)));
        return { w, reps: rep(() => plan.lo), tipo: 'baja', texto: `Dos días por debajo de ${plan.lo} repeticiones: baja a ${kg(w)} y vuelve a subir.` };
      }
    }
    return { w: u.w, reps: rep(i => Math.min(plan.hi, prev(i) + 1)), tipo: 'reps', texto: 'Mismo peso: busca una repetición más por serie.' };
  },

  // Mejor marca de un grupo de series: 1RM estimado, o repeticiones/segundos si no hay carga que contar
  marca(ej, sets, corporal) {
    let m = { v: 0, uni: 'rm', set: null };
    for (const s of sets) {
      const c = ej.material === 'tiempo' ? 0 : Logica.carga(ej, s, corporal);
      const v = c > 0 ? Logica.rm(c, s.r) : s.r, uni = c > 0 ? 'rm' : ej.material === 'tiempo' ? 's' : 'reps';
      if (!m.set || (uni === 'rm' && m.uni !== 'rm') || (uni === m.uni && v > m.v)) m = { v, uni, set: s };
    }
    return m;
  },

  // Récords de una sesión frente a todo lo anterior
  records(sesion, sesiones, ejDe) {
    const antes = sesiones.filter(s => s.id !== sesion.id && s.ini < sesion.ini), out = [];
    for (const x of new Set(sesion.ej.map(e => e.x))) {
      const ej = ejDe(x), h = Logica.historial(antes, x), sets = sesion.ej.filter(e => e.x === x).flatMap(Logica.efectivas);
      if (!h.length || !sets.length) continue;
      const m = Logica.marca(ej, sets, sesion.pc), previas = h.map(k => Logica.marca(ej, k.sets, k.s.pc)).filter(k => k.uni === m.uni);
      const p = Math.max(0, ...previas.map(k => k.v));
      if (previas.length && m.v > p + .01) out.push({ x, ...m, antes: p });
    }
    return out;
  },

  tonelaje(sesion, ejDe) { return sesion.ej.reduce((t, e) => { const j = ejDe(e.x); return j.material === 'tiempo' ? t : t + Logica.efectivas(e).reduce((a, s) => a + Math.max(0, Logica.carga(j, s, sesion.pc)) * s.r, 0); }, 0); },
  nSeries(sesion) { return sesion.ej.reduce((t, e) => t + Logica.efectivas(e).length, 0); },

  lunes(t, semanas = 0) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7 + 7 * semanas); return d.getTime(); },

  // Series por músculo: 1 para el principal, media para los secundarios
  volumen(sesiones, desde, hasta, ejDe) {
    const v = {};
    for (const s of sesiones) if (s.ini >= desde && s.ini < hasta) for (const e of s.ej) {
      const n = Logica.efectivas(e).length, j = ejDe(e.x);
      v[j.musculo] = (v[j.musculo] || 0) + n;
      for (const m of j.sec) v[m] = (v[m] || 0) + n / 2;
    }
    return v;
  },

  // Rutina que toca: la siguiente a la última hecha
  siguiente(rutinas, sesiones) {
    if (!rutinas.length) return null;
    const ult = [...sesiones].sort((a, b) => b.ini - a.ini).find(s => rutinas.some(r => r.id === s.rid));
    return ult ? rutinas[(rutinas.findIndex(r => r.id === ult.rid) + 1) % rutinas.length] : rutinas[0];
  }
};
if (typeof module !== 'undefined') module.exports = Logica;
