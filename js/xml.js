/* LECTURA DE FACTURAS XML (CFDI 3.3 y 4.0). Todo ocurre en el aparato; nada se envía. */
(function (g) {
  'use strict';
  const CF = g.CF = g.CF || {};
  const c = p => Math.round(Number(p || 0) * 100);
  const LIMITE = 3 * 1024 * 1024;
  const ent = s => s.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, (t, k) => {
    const f = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[k.toLowerCase()];
    if (f) return f;
    const n = k[1].toLowerCase() === 'x' ? parseInt(k.slice(2), 16) : +k.slice(1);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  });
  // Lector pequeño: solo etiquetas y atributos. No interpreta DOCTYPE ni entidades externas.
  function arbol(txt) {
    txt = txt.replace(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>/g, '');
    if (/<!DOCTYPE|<!ENTITY/i.test(txt)) throw Error('El archivo trae instrucciones que una factura no debe tener.');
    const raiz = { n: '', a: {}, h: [] }, pila = [raiz];
    const re = /<(\/?)(?:[\w.-]+:)?([\w.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
    let m;
    while ((m = re.exec(txt))) {
      if (m[1]) { if (pila.length < 2 || pila[pila.length - 1].n !== m[2]) throw Error('El XML está incompleto o dañado.'); pila.pop(); continue; }
      const x = { n: m[2], a: {}, h: [] };
      for (const k of m[3].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) x.a[k[1].replace(/^.*:/, '')] = ent(k[2] != null ? k[2] : k[3]);
      pila[pila.length - 1].h.push(x);
      if (!m[4]) pila.push(x);
    }
    if (pila.length !== 1) throw Error('El XML está incompleto o dañado.');
    return raiz;
  }
  const hijo = (x, n) => x && x.h.find(y => y.n === n);
  const todos = (x, n, l = []) => { for (const y of x.h) { if (y.n === n) l.push(y); todos(y, n, l); } return l; };

  CF.leerCfdi = function (txt) {
    if (txt.length > LIMITE) throw Error('El archivo es demasiado grande para ser una factura.');
    const C = hijo(arbol(txt.replace(/^\uFEFF/, '')), 'Comprobante');
    if (!C) throw Error('No es una factura electrónica (CFDI).');
    const a = C.a, tim = todos(C, 'TimbreFiscalDigital')[0], E = hijo(C, 'Emisor'), R = hijo(C, 'Receptor');
    if (!['3.3', '4.0'].includes(a.Version)) throw Error('Versión de factura no reconocida: ' + (a.Version || 'sin versión') + '.');
    if (!tim || !tim.a.UUID) throw Error('La factura no está timbrada (no tiene folio fiscal).');
    if (!E || !R || !/^\d{4}-\d{2}-\d{2}/.test(a.Fecha || '')) throw Error('A la factura le faltan datos.');
    const tc = !a.Moneda || a.Moneda === 'MXN' || a.Moneda === 'XXX' ? 1 : Number(a.TipoCambio);
    if (!(tc > 0)) throw Error('Está en ' + a.Moneda + ' y no trae tipo de cambio.');
    const $ = v => Math.round(Number(v || 0) * tc * 100);
    const base = { uuid: tim.a.UUID.toUpperCase(), tipo: a.TipoDeComprobante, fecha: a.Fecha.slice(0, 10),
      emisor: { rfc: (E.a.Rfc || '').toUpperCase(), nombre: E.a.Nombre || '' }, receptor: { rfc: (R.a.Rfc || '').toUpperCase(), nombre: R.a.Nombre || '' } };
    if (base.tipo === 'P') {
      base.pagos = [];
      for (const p of todos(C, 'Pago')) for (const d of todos(p, 'DoctoRelacionado')) base.pagos.push({
        uuid: (d.a.IdDocumento || '').toUpperCase(), fecha: (p.a.FechaPago || '').slice(0, 10), saldoAntes: c(d.a.ImpSaldoAnt), pagado: c(d.a.ImpPagado) });
      return base;
    }
    if (base.tipo !== 'I' && base.tipo !== 'E') throw Error({ N: 'Es un recibo de nómina; esta versión no los registra.', T: 'Es una factura de traslado; no tiene ingresos ni gastos.' }[base.tipo] || 'Tipo de factura no reconocido.');
    const imp = hijo(C, 'Impuestos'), tras = imp && hijo(imp, 'Traslados'), rete = imp && hijo(imp, 'Retenciones');
    let iva = 0, grav = 0, otros = 0; const tasas = new Set();
    for (const t of tras ? tras.h : []) {
      if (t.a.Impuesto !== '002') { otros += $(t.a.Importe); continue; }
      const tasa = t.a.TipoFactor === 'Exento' ? 'exento' : String(+(Number(t.a.TasaOCuota) * 100).toFixed(2));
      tasas.add(tasa); iva += $(t.a.Importe);
      if (Number(t.a.TasaOCuota) > 0) grav += t.a.Base != null ? $(t.a.Base) : Math.round($(t.a.Importe) / Number(t.a.TasaOCuota));
    }
    base.subtotal = $(a.SubTotal) - $(a.Descuento) + otros; base.iva = iva; base.gravado = grav;
    base.tasa = tasas.size === 1 ? [...tasas][0] : tasas.size ? 'mixta' : 'exento';
    base.retIsr = 0; base.retIva = 0;
    for (const t of rete ? rete.h : []) { if (t.a.Impuesto === '001') base.retIsr += $(t.a.Importe); if (t.a.Impuesto === '002') base.retIva += $(t.a.Importe); }
    base.total = $(a.Total); base.credito = a.MetodoPago === 'PPD'; base.efectivo = a.FormaPago === '01';
    const k = todos(C, 'Concepto')[0]; base.descripcion = k ? (k.a.Descripcion || '') : '';
    if (Math.abs(base.subtotal + iva - base.retIsr - base.retIva - base.total) > 100) base.revisar = 'El total no cuadra con los impuestos que sabemos leer.';
    if (base.tipo === 'E') for (const f of ['subtotal', 'iva', 'gravado', 'retIsr', 'retIva', 'total']) base[f] = -base[f] || 0;
    return base;
  };

  // Convierte varias facturas en movimientos. No repite folios. Devuelve lo que se guardaría, sin guardarlo.
  // op: { rfc, sentido:'ingreso'|'gasto' (si no hay rfc), negocio, id() }
  CF.importarCfdi = function (archivos, existentes, op) {
    const res = { nuevos: [], cambiados: [], repetidos: [], errores: [], avisos: [] };
    const lista = existentes.map(m => ({ ...m })), previos = new Set(existentes.map(m => m.id)), tocados = new Set();
    const vistos = new Set(lista.map(m => m.uuid).filter(Boolean)), pagosVistos = new Set(lista.flatMap(m => m.pagosUuid || []));
    const leidas = [];
    for (const f of archivos) { try { leidas.push({ f, d: CF.leerCfdi(f.texto) }); } catch (e) { res.errores.push({ archivo: f.nombre, motivo: e.message }); } }
    leidas.sort((a, b) => (a.d.tipo === 'P') - (b.d.tipo === 'P') || a.d.fecha.localeCompare(b.d.fecha));
    const rfc = (op.rfc || '').toUpperCase().trim();
    for (const { f, d } of leidas) {
      if (rfc && d.emisor.rfc !== rfc && d.receptor.rfc !== rfc) { res.errores.push({ archivo: f.nombre, motivo: 'La factura no es tuya: tu RFC no aparece.' }); continue; }
      if (d.tipo === 'P') {
        let usado = false, repetido = false;
        d.pagos.forEach((p, i) => {
          const clave = d.uuid + ':' + i;
          if (pagosVistos.has(clave)) { repetido = true; return; }
          const m = lista.find(x => x.uuid === p.uuid && !x.fechaPago);
          if (!m) return;
          usado = true; pagosVistos.add(clave); m.pagosUuid = [...(m.pagosUuid || []), clave];
          tocados.add(m.id);
          if (p.pagado >= p.saldoAntes || p.saldoAntes <= 0) { m.fechaPago = p.fecha; return; }
          // Pago parcial: se separa la parte cobrada; el resto sigue pendiente.
          const r = p.pagado / p.saldoAntes, parte = { ...m, id: op.id(), fechaPago: p.fecha, uuid: '', deUuid: m.uuid, pagosUuid: [clave], nota: 'Pago parcial. ' + (m.nota || '') };
          for (const k of ['subtotal', 'iva', 'gravado', 'retIsr', 'retIva']) { parte[k] = Math.round((m[k] || 0) * r); m[k] = (m[k] || 0) - parte[k]; }
          lista.push(parte); tocados.add(parte.id);
        });
        if (!usado) (repetido ? res.repetidos : res.errores).push(repetido ? f.nombre : { archivo: f.nombre, motivo: 'Es un comprobante de pago. Primero agrega la factura a la que corresponde.' });
        continue;
      }
      if (vistos.has(d.uuid)) { res.repetidos.push(f.nombre); continue; }
      vistos.add(d.uuid);
      const tipo = rfc ? (d.emisor.rfc === rfc ? 'ingreso' : 'gasto') : op.sentido, otro = tipo === 'ingreso' ? d.receptor : d.emisor;
      const m = { id: op.id(), tipo, negocio: op.negocio, fecha: d.fecha, fechaPago: d.credito ? '' : d.fecha, concepto: (d.descripcion || 'Factura').slice(0, 140), quien: otro.nombre || otro.rfc,
        cliente: otro.rfc.length === 12 ? 'empresa' : 'particular', canal: 'directo', categoria: tipo === 'ingreso' ? 'Ventas' : 'Otros gastos', factura: true, efectivo: d.efectivo, personal: false,
        tasa: d.tasa, subtotal: d.subtotal, gravado: d.gravado, iva: d.iva, retIsr: d.retIsr, retIva: d.retIva, uuid: d.uuid, nota: '', origen: 'xml' };
      lista.push(m); tocados.add(m.id);
      if (d.credito) res.avisos.push({ archivo: f.nombre, motivo: 'Es a crédito: queda pendiente hasta que agregues el comprobante de pago o pongas la fecha.' });
      if (d.revisar) res.avisos.push({ archivo: f.nombre, motivo: d.revisar });
      if (d.tipo === 'E') res.avisos.push({ archivo: f.nombre, motivo: 'Es una devolución o descuento: se registró en negativo.' });
    }
    for (const m of lista) if (tocados.has(m.id)) (previos.has(m.id) ? res.cambiados : res.nuevos).push(m);
    return res;
  };
})(globalThis);
