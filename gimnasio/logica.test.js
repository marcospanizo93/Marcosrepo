const test = require('node:test'), eq = require('node:assert').deepStrictEqual, ok = require('node:assert').ok;
const L = require('./logica.js'), D = require('./datos.js');
const barra = { material: 'barra', musculo: 'Pecho', sec: ['Tríceps'] }, plan = { x: 'b', n: 3, lo: 6, hi: 8, sub: 2.5 };
const ses = (dia, w, reps, extra = {}) => ({ id: 's' + dia, ini: dia * 864e5, ej: [{ x: 'b', sets: reps.map(r => ({ w, r, d: 1, ...extra })) }] });

test('números con coma', () => { eq(L.num('82,5'), 82.5); eq(L.num(''), null); eq(L.num('abc'), null); eq(L.num('-20'), -20); });
test('1RM de Epley', () => { eq(L.rm(100, 1), 100); eq(Math.round(L.rm(100, 6)), 120); eq(L.rm(0, 5), 0); });
test('discos por lado', () => {
  const j = [25, 20, 15, 10, 5, 2.5, 1.25];
  eq(L.discos(82.5, 20, j), { lado: [25, 5, 1.25], falta: 0, menos: false });
  eq(L.discos(100, 20, [20]).lado, [20, 20]); eq(L.discos(81, 20, j).falta, 1); ok(L.discos(10, 20, j).menos);
});
test('primera vez no inventa peso', () => { const s = L.sugerir(plan, barra, []); eq(s.w, null); eq(s.reps, [6, 6, 6]); });
test('sube al completar el rango', () => { const s = L.sugerir(plan, barra, [ses(1, 80, [8, 8, 8])]); eq([s.w, s.tipo, s.reps[0]], [82.5, 'sube', 6]); });
test('no sube si faltan series', () => eq(L.sugerir(plan, barra, [ses(1, 80, [8, 8])]).w, 80));
test('mismo peso, una repetición más, sin pasar del máximo', () => { const s = L.sugerir(plan, barra, [ses(1, 80, [8, 7, 6])]); eq([s.w, s.reps], [80, [8, 8, 7]]); });
test('sube si sobraron 4 repeticiones', () => eq(L.sugerir(plan, barra, [ses(1, 80, [6, 6, 6], { rir: 4 })]).w, 82.5));
test('descarga tras dos días malos, no tras uno', () => {
  eq(L.sugerir(plan, barra, [ses(1, 80, [5, 5, 4]), ses(3, 80, [5, 4, 4])]).w, 72.5);
  eq(L.sugerir(plan, barra, [ses(1, 80, [7, 7, 6]), ses(3, 80, [5, 4, 4])]).w, 80);
});
test('el calentamiento no cuenta ni llega al peso de trabajo', () => {
  const s = ses(1, 80, [8, 8, 8]); s.ej[0].sets.unshift({ w: 100, r: 1, d: 1, t: 'c' }); eq(L.sugerir(plan, barra, [s]).w, 82.5);
  const c = L.calentamiento(100, 'barra', 20); eq(c.map(x => x.w), [20, 40, 60, 80]); ok(L.calentamiento(20, 'barra', 20).length === 0);
});
test('peso corporal: sin peso anotado cuenta repeticiones', () => {
  const d = { material: 'corporal', musculo: 'Espalda', sec: [] };
  eq(L.marca(d, [{ w: 0, r: 9 }]).uni, 'reps'); eq(L.marca(d, [{ w: 10, r: 1 }], 80).v, 90);
});
test('récords solo si había algo antes', () => {
  const a = ses(1, 80, [8]), b = ses(3, 82.5, [8]), de = () => barra;
  eq(L.records(a, [a, b], de).length, 0); eq(L.records(b, [a, b], de).length, 1); eq(L.records(ses(5, 80, [8]), [a, b], de).length, 0);
});
test('volumen semanal', () => eq(L.volumen([ses(1, 80, [8, 8, 8])], 0, 9e9, () => barra), { 'Pecho': 3, 'Tríceps': 1.5 }));
test('la semana empieza en lunes', () => { eq(new Date(L.lunes(new Date(2026, 11, 20, 23))).getDate(), 14); eq(new Date(L.lunes(new Date(2026, 11, 21, 0, 1))).getDate(), 21); });
test('rutina siguiente da la vuelta', () => {
  const r = [{ id: 'a' }, { id: 'b' }]; eq(L.siguiente(r, []).id, 'a'); eq(L.siguiente(r, [{ rid: 'b', ini: 2 }, { rid: 'a', ini: 1 }]).id, 'a');
});
test('los programas usan ejercicios que existen', () => {
  const ids = D.EJERCICIOS.map(e => e[0]); eq(new Set(ids).size, ids.length);
  for (const e of D.EJERCICIOS) { ok([e[2], ...e[3]].every(m => D.MUSCULOS.includes(m)), e[0]); ok(D.MATERIAL[e[4]]); }
  for (const p of D.PROGRAMAS) for (const [, l] of p.rutinas) for (const [x, n, lo, hi] of l) { ok(ids.includes(x), x); ok(n > 0 && lo <= hi); }
});
