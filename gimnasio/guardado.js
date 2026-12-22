// Guardado. Cada cosa (sesión, rutina, ajuste) es un registro con fecha de cambio `u`.
// Siempre se escribe en este navegador; dentro de claude.ai se sincroniza además con la cuenta.
// Si dos copias difieren gana la más reciente. Lo borrado queda como marca {del:true} para borrarlo en todos los dispositivos.
const Guardado = (() => {
  const PRE = 'fuerza:', datos = {}, sucios = new Set(), enviando = new Set();
  let uid = 'local', col = null, estado = 'local', alCambiar = () => {}, reloj;
  const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };

  function leer() {
    for (const k in datos) delete datos[k];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), p = PRE + uid + ':'; if (k.startsWith(p)) try { datos[k.slice(p.length)] = JSON.parse(localStorage.getItem(k)); } catch {} } } catch {}
  }
  const local = id => ls.set(PRE + uid + ':' + id, JSON.stringify(datos[id]));

  function enviar() {
    if (!col) return;
    for (const id of sucios) {
      if (enviando.has(id)) continue;
      const u = datos[id].u; enviando.add(id);
      col.doc(id).set(JSON.parse(JSON.stringify(datos[id])))
        .then(() => { if (datos[id]?.u === u) sucios.delete(id); else luego(); estado = 'cuenta'; })
        .catch(e => { estado = e?.code === 'quota_exceeded' ? 'lleno' : 'espera'; if (!['invalid_argument', 'quota_exceeded', 'revoked'].includes(e?.code)) luego(15000); })
        .finally(() => enviando.delete(id));
    }
  }
  function luego(ms = 500) { clearTimeout(reloj); reloj = setTimeout(enviar, ms); }

  function poner(id, obj) {
    obj.u = Math.max(Date.now(), (datos[id]?.u || 0) + 1); datos[id] = obj;
    const ok = local(id); sucios.add(id); luego();
    return ok || !!col;
  }

  async function conectar(listo) {
    const [user, db] = await Promise.all([window.claude.use('user'), window.claude.use('db')]);
    const id = await user?.id();
    if (!db || !id) return listo();
    if (uid !== id) {
      const previos = uid === 'local' ? { ...datos } : {}; // lo apuntado antes de saber quién eres pasa a tu cuenta
      uid = id; leer(); ls.set(PRE + 'ultimo', id);
      for (const k in previos) if (!datos[k] || previos[k].u > datos[k].u) { datos[k] = previos[k]; local(k); }
      try { for (const k in previos) localStorage.removeItem(PRE + 'local:' + k); } catch {}
    }
    col = db.collection('data/users/' + id); estado = 'espera';
    let primera = true;
    col.onSnapshot(snap => {
      const vistos = new Set(); let cambio = false;
      for (const d of snap.docs) {
        const r = d.data(); vistos.add(d.id);
        if (!datos[d.id] || r.u > datos[d.id].u) { datos[d.id] = JSON.parse(JSON.stringify(r)); local(d.id); sucios.delete(d.id); cambio = true; }
        else if (datos[d.id].u > r.u) sucios.add(d.id);
      }
      if (!snap.metadata.fromCache) {
        if (primera) for (const k in datos) if (!vistos.has(k)) sucios.add(k);
        primera = false; if (!sucios.size) estado = 'cuenta'; listo();
      } else if (snap.docs.length) listo();
      if (sucios.size) luego();
      if (cambio) alCambiar();
    }, () => { estado = 'espera'; listo(); });
  }

  return {
    datos, poner,
    borrar(id) { return poner(id, { k: datos[id]?.k, del: true }); },
    lista(k) { return Object.values(datos).filter(r => r.k === k && !r.del); },
    uno(id) { const r = datos[id]; return r && !r.del ? r : null; },
    get estado() { return !window.claude?.use ? 'local' : sucios.size && estado === 'cuenta' ? 'espera' : estado; },
    // listo() se llama una vez, cuando ya se puede pintar sin riesgo de pisar lo guardado en la cuenta
    abrir(listo, cambio) {
      alCambiar = cambio; let hecho = false; const una = () => { if (!hecho) { hecho = true; clearTimeout(t); listo(); } };
      uid = ls.get(PRE + 'ultimo') || 'local'; leer();
      const t = setTimeout(una, window.claude?.use ? 10000 : 0);
      if (window.claude?.use) { if (Object.keys(datos).length) una(); conectar(una).catch(una); } else una();
      addEventListener('online', () => luego(0)); addEventListener('visibilitychange', () => { if (document.hidden) enviar(); });
    }
  };
})();
