/* DATOS. Se guardan primero en este aparato (IndexedDB). Con cuenta, cada cambio entra además a la cola «por subir».
   El ejemplo vive en otra base, separada de los datos reales, y nunca se sube. */
(function (g) {
  'use strict';
  const CF = g.CF = g.CF || {};
  const ALM = ['movimientos', 'negocios', 'config'], TODO = [...ALM, 'cola', 'sync'], REAL = 'control-fiscal';
  const bds = {}; let act = REAL;
  const pide = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const fin = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error || Error('No se pudo guardar.')); });
  const marca = () => crypto.getRandomValues(new Uint32Array(2)).join('-');
  // Va en la misma operación que el cambio: se guardan los dos o ninguno.
  function encola(t, cambios) {
    if (act !== REAL) return;
    const r = t.objectStore('sync').get('sync');
    r.onsuccess = () => { if (r.result && r.result.usuario) mete(t, cambios); };
  }
  function mete(t, cambios) { for (const c of cambios) t.objectStore('cola').put({ k: c.tabla + '/' + c.id, tabla: c.tabla, id: c.id, borrado: !c.datos, datos: c.datos || {}, editado: Date.now(), n: marca() }); }
  const pon = (t, f) => { const s = t.objectStore(f.tabla); f.borrado ? s.delete(f.id) : s.put({ ...f.datos, id: f.id }); };
  const avisa = () => { if (act === REAL && CF.datos.alGuardar) CF.datos.alGuardar(); };
  CF.datos = {
    alGuardar: null,
    async abrir(nombre) {
      if (!bds[nombre]) {
        const r = indexedDB.open(nombre, 2);
        r.onupgradeneeded = () => { for (const a of TODO) if (!r.result.objectStoreNames.contains(a)) r.result.createObjectStore(a, { keyPath: a === 'cola' ? 'k' : 'id' }); };
        const b = bds[nombre] = await pide(r);
        b.onversionchange = () => { b.close(); delete bds[nombre]; };
      }
      act = nombre;
    },
    async leer() {
      const t = bds[act].transaction(ALM), [m, n, c] = await Promise.all(ALM.map(a => pide(t.objectStore(a).getAll())));
      return { movimientos: m, negocios: n, config: c.find(x => x.id === 'config') || { id: 'config' } };
    },
    async guardar(almacen, lista) {
      const l = [].concat(lista), t = bds[act].transaction([almacen, 'cola', 'sync'], 'readwrite');
      for (const x of l) t.objectStore(almacen).put(x);
      encola(t, l.map(x => ({ tabla: almacen, id: x.id, datos: x }))); await fin(t); avisa();
    },
    async borrar(almacen, id) { const t = bds[act].transaction([almacen, 'cola', 'sync'], 'readwrite'); t.objectStore(almacen).delete(id); encola(t, [{ tabla: almacen, id }]); await fin(t); avisa(); },
    // Todo o nada: si algo falla, se queda lo que había.
    async reemplazar(d) {
      const antes = await this.leer(), t = bds[act].transaction(TODO, 'readwrite'), nuevos = { movimientos: d.movimientos, negocios: d.negocios, config: [{ ...d.config, id: 'config' }] }, cam = [];
      for (const a of ALM) {
        const s = t.objectStore(a), ids = new Set(nuevos[a].map(x => x.id)); s.clear();
        for (const x of nuevos[a]) { s.put(x); cam.push({ tabla: a, id: x.id, datos: x }); }
        if (a !== 'config') for (const x of antes[a]) if (!ids.has(x.id)) cam.push({ tabla: a, id: x.id });
      }
      encola(t, cam); await fin(t); avisa();
    },

    // --- Para la sincronización: siempre sobre los datos reales, aunque se esté viendo el ejemplo ---
    async estado() { const t = bds[REAL].transaction(['cola', 'sync']), [s, n] = await Promise.all([pide(t.objectStore('sync').get('sync')), pide(t.objectStore('cola').count())]); return { usuario: '', version: 0, ...s, pendientes: n }; },
    cola: n => pide(bds[REAL].transaction('cola').objectStore('cola').getAll(null, n)),
    // Quita de la cola lo subido, salvo que se haya vuelto a editar mientras subía; luego pone lo que ganó en el servidor.
    async subido(lista, ganaron) {
      const t = bds[REAL].transaction(TODO, 'readwrite'), q = t.objectStore('cola'), g2 = new Map(ganaron.map(f => [f.tabla + '/' + f.id, f]));
      for (const c of lista) { const r = q.get(c.k); r.onsuccess = () => { if (r.result && r.result.n === c.n) { q.delete(c.k); if (g2.has(c.k)) pon(t, g2.get(c.k)); } }; }
      await fin(t);
    },
    async bajado(filas, version) {
      const t = bds[REAL].transaction(TODO, 'readwrite'), s = t.objectStore('sync');
      for (const f of filas) { const r = t.objectStore('cola').get(f.tabla + '/' + f.id); r.onsuccess = () => { if (!r.result) pon(t, f); }; }
      const r = s.get('sync'); r.onsuccess = () => { if (r.result) s.put({ ...r.result, version }); };
      await fin(t);
    },
    // Primera vez en este aparato: junta lo de aquí con lo de la cuenta, sin repetir negocios.
    async enlazar(usuario, filas, version) {
      const t = bds[REAL].transaction(TODO, 'readwrite'), [m, n, c] = await Promise.all(ALM.map(a => pide(t.objectStore(a).getAll())));
      const en = a => new Set(filas.filter(f => f.tabla === a).map(f => f.id)), fm = en('movimientos'), fn = en('negocios'), vivos = filas.filter(f => f.tabla === 'negocios' && !f.borrado), sube = [], cambia = {};
      for (const x of n) if (!fn.has(x.id)) {
        const otro = vivos.find(f => f.datos.nombre.trim().toLowerCase() === x.nombre.trim().toLowerCase());
        if (otro) { cambia[x.id] = otro.id; t.objectStore('negocios').delete(x.id); }
        else if (vivos.length && !m.some(y => y.negocio === x.id)) t.objectStore('negocios').delete(x.id);
        else sube.push({ tabla: 'negocios', id: x.id, datos: x });
      }
      for (const x of m) if (!fm.has(x.id)) { const y = cambia[x.negocio] ? { ...x, negocio: cambia[x.negocio] } : x; if (y !== x) t.objectStore('movimientos').put(y); sube.push({ tabla: 'movimientos', id: y.id, datos: y }); }
      if (c.length && !en('config').has('config')) sube.push({ tabla: 'config', id: 'config', datos: c[0] });
      for (const f of filas) pon(t, f);
      t.objectStore('cola').clear(); mete(t, sube); t.objectStore('sync').put({ id: 'sync', usuario, version });
      await fin(t);
    },
    async vaciar() { const t = bds[REAL].transaction(TODO, 'readwrite'); for (const a of TODO) t.objectStore(a).clear(); await fin(t); }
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
