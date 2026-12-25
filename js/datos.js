/* DATOS. Se guardan solo en este aparato (IndexedDB). El ejemplo vive en otra base, separada de los datos reales. */
(function (g) {
  'use strict';
  const CF = g.CF = g.CF || {};
  const ALM = ['movimientos', 'negocios', 'config'];
  let bd = null;
  const pide = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const fin = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error || Error('No se pudo guardar.')); });
  CF.datos = {
    async abrir(nombre) {
      if (bd) bd.close();
      const r = indexedDB.open(nombre, 1);
      r.onupgradeneeded = () => { for (const a of ALM) r.result.createObjectStore(a, { keyPath: 'id' }); };
      bd = await pide(r);
      bd.onversionchange = () => bd.close();
    },
    async leer() {
      const t = bd.transaction(ALM), [m, n, c] = await Promise.all(ALM.map(a => pide(t.objectStore(a).getAll())));
      return { movimientos: m, negocios: n, config: c.find(x => x.id === 'config') || { id: 'config' } };
    },
    async guardar(almacen, lista) { const t = bd.transaction(almacen, 'readwrite'), s = t.objectStore(almacen); for (const x of [].concat(lista)) s.put(x); await fin(t); },
    async borrar(almacen, id) { const t = bd.transaction(almacen, 'readwrite'); t.objectStore(almacen).delete(id); await fin(t); },
    // Todo o nada: si algo falla, se queda lo que había.
    async reemplazar(d) {
      const t = bd.transaction(ALM, 'readwrite');
      for (const a of ALM) t.objectStore(a).clear();
      for (const m of d.movimientos) t.objectStore('movimientos').put(m);
      for (const n of d.negocios) t.objectStore('negocios').put(n);
      t.objectStore('config').put({ ...d.config, id: 'config' });
      await fin(t);
    }
  };

  // --- Respaldo con contraseña: AES-GCM de 256 bits; la llave sale de la contraseña con PBKDF2 ---
  const VUELTAS = 600000;
  const b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  const des = s => Uint8Array.from(atob(s), x => x.charCodeAt(0));
  async function llave(clave, sal, vueltas) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: vueltas }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  CF.cifrar = async function (datos, clave) {
    if (clave.length < 8) throw Error('Usa una contraseña de 8 caracteres o más.');
    const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const x = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await llave(clave, sal, VUELTAS), new TextEncoder().encode(JSON.stringify(datos)));
    return JSON.stringify({ programa: 'control-fiscal', version: 1, vueltas: VUELTAS, sal: b64(sal), iv: b64(iv), datos: b64(new Uint8Array(x)) });
  };
  CF.descifrar = async function (texto, clave) {
    let r;
    try { r = JSON.parse(texto); } catch { throw Error('El archivo no es un respaldo de este programa.'); }
    if (!r || r.programa !== 'control-fiscal' || r.version !== 1 || !(r.vueltas >= 100000 && r.vueltas <= 5000000)) throw Error('El archivo no es un respaldo de este programa.');
    let d;
    try { d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: des(r.iv) }, await llave(clave, des(r.sal), r.vueltas), des(r.datos)))); } catch { throw Error('La contraseña no es correcta o el archivo está dañado.'); }
    CF.validar(d);
    return d;
  };
  CF.validar = function (d) {
    const ok = d && Array.isArray(d.movimientos) && Array.isArray(d.negocios) && d.config && typeof d.config === 'object' &&
      d.negocios.every(n => typeof n.id === 'string' && typeof n.nombre === 'string') &&
      d.movimientos.every(m => typeof m.id === 'string' && ['ingreso', 'gasto'].includes(m.tipo) && /^\d{4}-\d{2}-\d{2}$/.test(m.fecha) && (!m.fechaPago || /^\d{4}-\d{2}-\d{2}$/.test(m.fechaPago)) && ['subtotal', 'iva', 'retIsr', 'retIva'].every(k => Number.isSafeInteger(m[k])));
    if (!ok) throw Error('El respaldo tiene datos que no se reconocen. No se cambió nada.');
  };
})(globalThis);
