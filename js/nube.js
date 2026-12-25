/* NUBE. Entrar a la cuenta y sincronizar: primero sube la cola, luego baja lo nuevo. Sin internet no pasa nada: se queda en la cola. */
(function (g) {
  'use strict';
  const CF = g.CF, K = CF.conexion, LL = 'control-fiscal-sesion', D = CF.datos;
  let ses = null, medio = null, corre = null, otra = false, reloj;
  const lee = () => { try { ses = JSON.parse(localStorage.getItem(LL)); } catch { ses = null; } }; lee();
  const N = CF.nube = { lista: !!K.url, estado: 'local', pendientes: 0, correo: ses ? ses.correo : '', ultima: 0, alCambiar: null };
  const falla = (t, o) => Object.assign(Error(t), o);
  const pinta = (estado, datos) => { N.estado = estado; if (N.alCambiar) N.alCambiar(!!datos); };
  const guarda = s => { ses = s; N.correo = s ? s.correo : ''; if (s) localStorage.setItem(LL, JSON.stringify(s)); else localStorage.removeItem(LL); };
  const arma = r => ({ acceso: r.access_token, renueva: r.refresh_token, vence: Date.now() + r.expires_in * 1000, usuario: r.user.id, correo: r.user.email });

  async function pide(ruta, cuerpo, acceso) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); let r, d;
    try {
      r = await fetch(K.url + ruta, { method: cuerpo ? 'POST' : 'GET', headers: { apikey: K.llave, 'content-type': 'application/json', ...(acceso ? { authorization: 'Bearer ' + acceso } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined, signal: c.signal, cache: 'no-store', credentials: 'omit' });
      const x = await r.text(); d = x ? JSON.parse(x) : null;
    } catch { throw falla('No hay conexión.', { red: true }); } finally { clearTimeout(t); }
    if (!r.ok) throw falla((d && (d.msg || d.message || d.error_description)) || 'Error ' + r.status, { codigo: r.status, red: r.status >= 500 || r.status === 429 });
    return d;
  }
  async function acceso(fuerza) {
    lee(); // Otra pestaña pudo renovar la sesión: se toma la más reciente.
    if (!ses) throw falla('Vuelve a entrar.', { caduca: true });
    if (!fuerza && ses.vence - 60000 > Date.now()) return ses.acceso;
    try { guarda(arma(await pide('/auth/v1/token?grant_type=refresh_token', { refresh_token: ses.renueva }))); } catch (e) { if (e.red) throw e; throw falla('Vuelve a entrar.', { caduca: true }); }
    return ses.acceso;
  }
  async function datos(ruta, cuerpo) { try { return await pide(ruta, cuerpo, await acceso()); } catch (e) { if (e.codigo !== 401) throw e; return pide(ruta, cuerpo, await acceso(true)); } }
  const bajar = v => datos('/rest/v1/cf_registros?select=tabla,id,datos,borrado,version&version=gt.' + v + '&order=version.asc&limit=500');

  async function ronda() {
    const e = await D.estado(); let cambio = false;
    if (e.usuario && e.usuario !== ses.usuario) throw falla('Los datos de este aparato son de otra cuenta.', { ajena: true });
    if (!e.usuario) {
      const todo = []; let v = 0, p; do { p = await bajar(v); todo.push(...p); if (p.length) v = p[p.length - 1].version; } while (p.length === 500);
      // Quien no tiene permiso recibe una lista vacía: se comprueba antes de enlazar.
      if (!todo.length) await datos('/rest/v1/rpc/cf_guardar', { p_cambios: [] });
      await D.enlazar(ses.usuario, todo, v); cambio = true;
    }
    for (let l; (l = await D.cola(100)).length;) {
      const g2 = await datos('/rest/v1/rpc/cf_guardar', { p_cambios: l.map(({ tabla, id, datos: x, borrado, editado }) => ({ tabla, id, datos: x, borrado, editado })) });
      await D.subido(l, g2); if (g2.length) cambio = true;
    }
    for (let p, v = (await D.estado()).version; ;) { p = await bajar(v); if (!p.length) break; v = p[p.length - 1].version; await D.bajado(p, v); cambio = true; if (p.length < 500) break; }
    return cambio;
  }
  // Una sola sincronización a la vez, también entre pestañas.
  const turno = f => navigator.locks ? navigator.locks.request('control-fiscal-sync', f) : f();
  N.sincroniza = function () {
    if (!N.lista || !ses) return Promise.resolve();
    if (corre) { otra = true; return corre; }
    corre = (async () => {
      let cambio = false, fin = 'aldia';
      N.pendientes = (await D.estado()).pendientes; pinta('subiendo');
      try { cambio = await turno(ronda); N.ultima = Date.now(); N.error = ''; } catch (e) { N.error = e.message; fin = e.red ? 'sinred' : e.caduca ? 'caduca' : e.ajena ? 'ajena' : e.codigo === 403 ? 'sinpermiso' : 'error'; }
      N.pendientes = (await D.estado()).pendientes; corre = null; pinta(fin, cambio);
      if (otra) { otra = false; if (fin === 'aldia') await N.sincroniza(); }
    })();
    return corre;
  };
  N.pronto = () => { if (!ses) return; clearTimeout(reloj); reloj = setTimeout(N.sincroniza, 1200); };

  N.entrar = async function (correo, clave) {
    const r = await pide('/auth/v1/token?grant_type=password', { email: correo, password: clave }).catch(e => { throw e.codigo === 400 ? falla('El correo o la contraseña no son correctos.') : e; });
    const f = (r.user.factors || []).find(x => x.status === 'verified' && x.factor_type === 'totp');
    if (f) { medio = { r, f }; return 'codigo'; }
    return listo(arma(r));
  };
  N.codigo = async function (codigo) {
    const base = '/auth/v1/factors/' + medio.f.id, a = medio.r.access_token, d = await pide(base + '/challenge', {}, a);
    const r = await pide(base + '/verify', { challenge_id: d.id, code: codigo }, a).catch(e => { throw e.red ? e : falla('El código no es correcto o ya venció.'); });
    medio = null; return listo(arma(r));
  };
  async function listo(s) {
    const e = await D.estado();
    if (e.usuario && e.usuario !== s.usuario) throw falla('Los datos de este aparato son de otra cuenta. Entra con esa cuenta.');
    guarda(s); await N.sincroniza(); return N.estado;
  }
  // Cierra la sesión y quita la copia de este aparato. Lo ya subido sigue en la cuenta.
  N.salir = async function () {
    clearTimeout(reloj); if (corre) await corre;
    const a = ses && ses.acceso, e = await D.estado();
    await turno(async () => { if (e.usuario) await D.vaciar(); }); guarda(null); N.pendientes = 0; N.estado = 'local';
    if (a) pide('/auth/v1/logout?scope=local', {}, a).catch(() => {});
  };
  N.dentro = () => !!ses;
  N.arranca = function () {
    if (!N.lista) return;
    D.alGuardar = N.pronto;
    addEventListener('online', N.sincroniza);
    addEventListener('offline', () => { if (ses) pinta('sinred'); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) N.sincroniza(); });
    setInterval(() => { if (!document.hidden && navigator.onLine) N.sincroniza(); }, 60000);
    N.sincroniza();
  };
})(globalThis);
