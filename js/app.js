/* PANTALLAS */
(function (g) {
  'use strict';
  const CF = g.CF, { pesos, c } = CF.dinero, $ = s => document.querySelector(s);
  const N = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const CAT = { ingreso: ['Ventas', 'Suscripciones', 'Servicios', 'Otros ingresos'], gasto: ['Mercancía para vender', 'Comisiones y envíos', 'Publicidad', 'Internet y programas', 'Equipo e inversión', 'Renta y servicios', 'Transporte', 'Honorarios', 'Otros gastos'] };
  const TASAS = { 16: '16 %', 8: '8 % (frontera)', 0: '0 %', exento: 'Exento o sin IVA', mixta: 'Varias tasas (de la factura)' };
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]);
  const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const nuevoId = () => crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
  const nomMes = k => N[+k.slice(5) - 1] + ' ' + k.slice(0, 4), fechaL = f => +f.slice(8) + ' de ' + N[+f.slice(5, 7) - 1] + ' de ' + f.slice(0, 4), corta = f => +f.slice(8) + ' ' + N[+f.slice(5, 7) - 1].slice(0, 3);
  const suma = (k, d) => { const x = new Date(Date.UTC(+k.slice(0, 4), +k.slice(5) - 1 + d, 1)); return x.toISOString().slice(0, 7); };
  const din = (x, cl) => '<span class="n ' + (x < 0 ? 'neg ' : '') + (cl || '') + '">' + pesos(x) + '</span>';
  const centavos = v => { const s = String(v).replace(/[$,\s]/g, ''); return /^\d{1,9}(\.\d{1,2})?$/.test(s) ? c(s) : NaN; };
  const TRAZO = { inicio: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', movimientos: 'M7 4v14m0 0l-3-3m3 3l3-3M17 20V6m0 0l-3 3m3-3l3 3', impuestos: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9.5 8h5M9.5 12h5', comparar: 'M5 20V10M12 20V4M19 20v-7', calendario: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4', aprende: 'M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14', ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', mas: 'M4 7h16M4 12h16M4 17h16', izq: 'M14 6l-6 6 6 6', der: 'M10 6l6 6-6 6', entra: 'M12 19V5m0 0l-6 6m6-6l6 6', sale: 'M12 5v14m0 0l-6-6m6 6l6-6' };
  const I = n => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + TRAZO[n] + '"/></svg>';
  const REG = { '': 'Aún no decido', resico: 'RESICO', resico7: 'RESICO con IVA al 7 %', actividad: 'Actividad Empresarial', plataformas: 'Plataformas, pago final' };

  const S = { ver: 'inicio', mes: hoy().slice(0, 7), camino: '', filtro: 'todos', busca: '', demo: false, d: { movimientos: [], negocios: [], config: {} }, sim: null };
  const cfg = () => S.d.config, nom = id => (S.d.negocios.find(n => n.id === id) || {}).nombre || 'Sin negocio';

  // --- Avisos y ventanas ---
  let reloj;
  function aviso(t, boton, fn) { const a = $('#aviso'); clearTimeout(reloj); a.textContent = t; if (boton) { const b = document.createElement('button'); b.textContent = boton; b.onclick = () => { a.className = ''; fn(); }; a.append(b); } a.className = 'ver'; reloj = setTimeout(() => { a.className = ''; }, boton ? 9000 : 4500); }
  function hoja(titulo, html) { const h = $('#hoja'); h.innerHTML = '<div class="hoja"><h2 id="hoja-titulo">' + E(titulo) + '</h2>' + html + '</div>'; if (!h.open) h.showModal(); h.scrollTop = 0; return h; }
  const cierra = () => { if ($('#hoja').open) $('#hoja').close(); };
  function pregunta(titulo, texto, si, peligro) { return new Promise(ok => { const h = hoja(titulo, '<p>' + E(texto) + '</p><div class="pie"><button class="btn sec" data-r="0">Cancelar</button><button class="btn ' + (peligro ? 'peligro' : '') + '" data-r="1">' + E(si) + '</button></div>'); let r = false; h.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => { r = b.dataset.r === '1'; h.close(); }; }); h.addEventListener('close', () => ok(r), { once: true }); }); }
  function baja(nombre, partes, tipo) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([partes], { type: tipo })); a.href = u; a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); }
  const falla = e => aviso('No se pudo completar: ' + (e && e.message || e));

  const cab = (t, conMes, extra) => '<div class="cab"><h1>' + t + '</h1><div class="fila">' + (conMes ? '<div class="mes"><button data-act="mes" data-v="-1" aria-label="Mes anterior">' + I('izq') + '</button><span aria-live="polite">' + nomMes(S.mes) + '</span><button data-act="mes" data-v="1" aria-label="Mes siguiente">' + I('der') + '</button></div>' : '') + (extra || '') + '</div></div>';
  const bNuevo = '<button class="btn" data-act="nuevo">Agregar</button>';
  const delMes = () => S.d.movimientos.filter(m => CF.mesDe(m.fechaPago) === S.mes);
  const sello = ok => ok ? '' : ' <span class="marca2 o">Sin confirmar</span>';

  // --- Inicio ---
  function inicio() {
    const l = delMes(), s = CF.sumas(l, CF.tasasDe(+S.mes.slice(0, 4))), cam = CF.caminos(S.d.movimientos, S.mes, cfg()), libres = cam.filter(x => !x.no.length), mio = cam.find(x => x.id === cfg().regimen);
    let ap, malo = '';
    if (!s.ingresos && !s.gastosTotal) ap = ['$0.00', 'Cuando registres algo cobrado o pagado en este mes, aquí verás cuánto apartar.'];
    else if (mio) ap = [pesos(mio.pagar), E(mio.nombre) + ', ISR e IVA de ' + nomMes(S.mes) + '. Estimado.' + sello(mio.confirmado)], malo = (mio.no.length ? '<div class="caja r"><p>' + mio.no.map(E).join('</p><p>') + '</p></div>' : '');
    else { const v = libres.map(x => x.pagar), a = Math.min(...v), b = Math.max(...v); ap = [a === b ? pesos(a) : pesos(a) + ' a ' + pesos(b), 'Todavía no eliges régimen. ' + (a === b ? 'Estimado de ISR e IVA.' : 'Va del camino más barato al más caro que podrías usar.')]; }
    const pend = S.d.movimientos.filter(m => m.tipo === 'ingreso' && !m.fechaPago), ojo = [];
    if (pend.length) ojo.push('Te deben ' + pesos(pend.reduce((t, m) => t + m.subtotal + m.iva, 0)) + ' en ' + pend.length + (pend.length === 1 ? ' venta' : ' ventas') + '. No cuentan hasta que te paguen.');
    if (s.sinFactura) ojo.push(s.sinFactura + (s.sinFactura === 1 ? ' ingreso no tiene' : ' ingresos no tienen') + ' factura. Lo que cobras debe facturarse; las ventas al público pueden ir en una factura global.');
    for (const x of s.descartados) ojo.push('«' + x.m.concepto + '» no baja tus impuestos: ' + x.motivo + '.');
    if (s.inversion) ojo.push('Compraste equipo por ' + pesos(s.inversion) + '. Se resta poco a poco; pregunta el porcentaje a tu contador.');
    if (s.exentos) ojo.push('Tienes ventas exentas de IVA. Entonces quizá no puedas restar todo el IVA de tus gastos; confírmalo.');
    const prox = CF.calendario(+hoy().slice(0, 4)).concat(CF.calendario(+hoy().slice(0, 4) - 1), CF.calendario(+hoy().slice(0, 4) + 1)).filter(x => x.fecha >= hoy()).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
    const meses = [5, 4, 3, 2, 1, 0].map(i => suma(S.mes, -i)).map(k => ({ k, s: CF.sumas(S.d.movimientos.filter(m => CF.mesDe(m.fechaPago) === k), CF.tasasDe(+k.slice(0, 4))) })), max = Math.max(1, ...meses.flatMap(x => [x.s.ingresos, x.s.gastosTotal]));
    const neg = S.d.negocios.map(n => ({ n, s: CF.sumas(l.filter(m => m.negocio === n.id), CF.tasasDe(+S.mes.slice(0, 4))) })).filter(x => x.s.ingresos || x.s.gastosTotal);
    return cab('Resumen', true, bNuevo) +
      '<section class="portada"><div><h2>Aparta para impuestos</h2><div class="g">' + ap[0] + '</div><p>' + ap[1] + '</p>' + malo + '</div><button class="btn" data-act="ir" data-v="impuestos">Ver de dónde sale</button></section><section class="cifras" aria-label="Resumen del mes"><div><span>Cobraste, sin IVA</span><b>' + pesos(s.ingresos) + '</b></div><div><span>Gastaste, sin IVA</span><b>' + pesos(s.gastosTotal) + '</b></div><div><span>Ganancia antes de ISR</span><b class="' + (s.ingresos < s.gastosTotal ? 'neg' : '') + '">' + pesos(s.ingresos - s.gastosTotal) + '</b></div></section>' +
      (S.d.movimientos.length ? '' : '<section class="libro vacio"><h2>Empieza con tu primer movimiento</h2><p>Agrega una venta o un gasto, o mira primero un mes inventado para conocer el programa.</p><div class="fila centro"><button class="btn" data-act="nuevo">Agregar movimiento</button><button class="btn sec" data-act="xml">Leer facturas XML</button>' + (S.demo ? '' : '<button class="btn sec" data-act="demo">Ver el ejemplo</button>') + '</div></section>') +
      '<div class="dos"><section class="libro"><h2>Para revisar</h2>' + (ojo.length ? '<ul class="l"><li>' + ojo.map(E).join('</li><li>') + '</li></ul>' : '<p class="nota">Nada pendiente en este mes.</p>') + (prox ? '<p><b>Próxima fecha:</b> ' + fechaL(prox.fecha) + '. ' + E(prox.titulo) + ', si ya estabas dado de alta.</p>' : '') + '</section>' +
      '<section class="libro"><h2>Por negocio</h2>' + (neg.length ? '<div class="tabla"><table><thead><tr><th>Negocio<th class="d">Cobrado<th class="d">Ganancia</thead><tbody>' + neg.map(x => '<tr><td>' + E(x.n.nombre) + '<td class="d">' + din(x.s.ingresos) + '<td class="d">' + din(x.s.ingresos - x.s.gastosTotal)).join('') + '</tbody></table></div><p class="nota">El impuesto se calcula por persona, juntando todos tus negocios.</p>' : '<p class="nota">Sin movimientos en este mes.</p>') + '</section></div>' +
      '<section class="libro"><h2>Últimos seis meses</h2><div class="clave nota"><span>Cobrado</span><span>Gastado</span></div><div class="meses">' + meses.map(x => '<div title="Cobrado ' + pesos(x.s.ingresos) + ', gastado ' + pesos(x.s.gastosTotal) + '"><div class="p" role="img" aria-label="' + nomMes(x.k) + ': cobrado ' + pesos(x.s.ingresos) + ', gastado ' + pesos(x.s.gastosTotal) + '"><i data-w="' + Math.max(0, x.s.ingresos / max * 100) + '"></i><i class="g" data-w="' + Math.max(0, x.s.gastosTotal / max * 100) + '"></i></div><span>' + N[+x.k.slice(5) - 1].slice(0, 3) + ' ' + x.k.slice(2, 4) + '</span></div>').join('') + '</div><p class="nota">Sin IVA.</p></section>';
  }

  // --- Movimientos ---
  function movimientos() {
    const q = S.busca.toLowerCase(), f = S.filtro;
    const l = S.d.movimientos.filter(m => (f === 'pendientes' ? !m.fechaPago : CF.mesDe(m.fechaPago || m.fecha) === S.mes) && (f === 'ingreso' || f === 'gasto' ? m.tipo === f : true) && (!q || (m.concepto + ' ' + m.quien + ' ' + nom(m.negocio)).toLowerCase().includes(q))).sort((a, b) => (b.fechaPago || b.fecha).localeCompare(a.fechaPago || a.fecha));
    const t = CF.tasasDe(+S.mes.slice(0, 4));
    return cab('Movimientos', true, '<button class="btn sec" data-act="xml">Leer XML</button>' + bNuevo) +
      '<div class="fichas">' + [['todos', 'Todos'], ['ingreso', 'Ingresos'], ['gasto', 'Gastos'], ['pendientes', 'Pendientes de todo el tiempo']].map(x => '<button data-act="filtro" data-v="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + x[1] + '</button>').join('') + '</div>' +
      '<section class="libro"><label class="c">Buscar<input id="busca" type="search" value="' + E(S.busca) + '" placeholder="Concepto, cliente o negocio"></label><div id="lista">' +
      (l.length ? l.map(m => { const no = m.tipo === 'gasto' && CF.motivoNoDeducible(m, t); return '<button class="mov" data-act="editar" data-v="' + E(m.id) + '"><span class="s' + (m.tipo === 'gasto' ? ' g' : '') + '">' + I(m.tipo === 'gasto' ? 'sale' : 'entra') + '</span><span class="t">' + E(m.concepto) + '</span><span class="m">' + din(m.tipo === 'gasto' ? -(m.subtotal + m.iva) : m.subtotal + m.iva) + '</span><span class="nota">' + corta(m.fechaPago || m.fecha) + ', ' + E(nom(m.negocio)) + (m.quien ? ', ' + E(m.quien) : '') + (m.fechaPago ? '' : ' <span class="marca2 o">Pendiente</span>') + (m.canal === 'plataforma' && m.tipo === 'ingreso' ? ' <span class="marca2">Plataforma</span>' : '') + (no ? ' <span class="marca2 r">No baja impuestos</span>' : '') + (m.tipo === 'ingreso' && !m.factura ? ' <span class="marca2 r">Sin factura</span>' : '') + '</span></button>'; }).join('') : '<p class="vacio nota">No hay movimientos aquí.</p>') + '</div></section>';
  }

  function formMov(m) {
    const nuevo = !m;
    m = m || { tipo: 'ingreso', negocio: (S.d.negocios[0] || {}).id, fecha: S.mes === hoy().slice(0, 7) ? hoy() : S.mes + '-01', tasa: '16', canal: 'directo', cliente: 'particular', factura: true, subtotal: 0, iva: 0, retIsr: 0, retIva: 0, categoria: 'Ventas' };
    if (nuevo) m.fechaPago = m.fecha;
    const op = (o, v) => Object.entries(o).map(([k, t]) => '<option value="' + E(k) + '"' + (String(v) === k ? ' selected' : '') + '>' + E(t) + '</option>').join(''), chk = (n, t, v) => '<label class="k"><input type="checkbox" name="' + n + '"' + (v ? ' checked' : '') + '><span>' + t + '</span></label>';
    const mon = v => v ? (v / 100).toFixed(2) : '', fijo = m.origen === 'xml';
    const tasas = { ...TASAS }; if (m.tasa !== 'mixta') delete tasas.mixta;
    const h = hoja(nuevo ? 'Agregar movimiento' : 'Editar movimiento', '<form novalidate>' + (fijo ? '<div class="caja v"><p>Viene de una factura XML: los montos no se cambian aquí.</p></div>' : '') +
      '<div class="campos"><fieldset class="todo seg"><label><input type="radio" name="tipo" value="ingreso"' + (m.tipo === 'ingreso' ? ' checked' : '') + (fijo ? ' disabled' : '') + '>Ingreso</label><label><input type="radio" name="tipo" value="gasto"' + (m.tipo === 'gasto' ? ' checked' : '') + (fijo ? ' disabled' : '') + '>Gasto</label></fieldset>' +
      '<label class="c todo">¿Qué fue?<input name="concepto" maxlength="140" value="' + E(m.concepto) + '" required></label>' +
      '<label class="c">Negocio<select name="negocio">' + op(Object.fromEntries(S.d.negocios.map(n => [n.id, n.nombre])), m.negocio) + '</select></label><label class="c">Categoría<select name="categoria"></select></label>' +
      '<label class="c">Monto<input class="n" name="monto" inputmode="decimal" autocomplete="off" value="' + (m.subtotal ? mon(m.subtotal + m.iva) : '') + '"' + (fijo ? ' disabled' : '') + ' placeholder="0.00"></label><label class="c">IVA<select name="tasa"' + (fijo ? ' disabled' : '') + '>' + op(tasas, m.tasa) + '</select></label>' +
      '<div class="todo">' + (fijo ? '' : chk('incluye', 'El monto ya incluye el IVA', true)) + '<p class="nota" id="desglose"></p></div>' +
      '<label class="c">Fecha de la venta o compra<input type="date" name="fecha" value="' + m.fecha + '"></label><label class="c">Fecha en que se pagó <small>(vacía si está pendiente)</small><input type="date" name="fechaPago" value="' + (m.fechaPago || '') + '"></label>' +
      '<label class="c todo">Cliente o proveedor <small>(opcional)</small><input name="quien" maxlength="120" value="' + E(m.quien) + '"></label>' +
      '<label class="c si-ing">¿Por dónde vendiste?<select name="canal">' + op({ directo: 'Directo: web, redes o en persona', plataforma: 'Mercado Libre u otra plataforma' }, m.canal) + '</select></label><label class="c si-ing">¿Quién compró?<select name="cliente">' + op({ particular: 'Una persona o público', empresa: 'Una empresa (persona moral)' }, m.cliente) + '</select></label>' +
      '<div class="todo">' + chk('factura', 'Tiene factura', m.factura) + '<div class="si-gas">' + chk('efectivo', 'Lo pagué en efectivo', m.efectivo) + chk('personal', 'Es personal, no del negocio', m.personal) + '</div><div class="si-ing">' + (fijo ? '' : chk('servicio', 'Es un servicio profesional que le di a una empresa', m.servicio)) + '</div></div>' +
      '<label class="c si-ing">ISR que te retuvieron<input class="n" name="retIsr" inputmode="decimal" value="' + mon(m.retIsr) + '" placeholder="0.00"' + (fijo && m.canal !== 'plataforma' && m.retIsr ? ' disabled' : '') + '></label><label class="c si-ing">IVA que te retuvieron<input class="n" name="retIva" inputmode="decimal" value="' + mon(m.retIva) + '" placeholder="0.00"' + (fijo && m.canal !== 'plataforma' && m.retIva ? ' disabled' : '') + '></label>' +
      '<div class="todo si-ing"><button type="button" class="btn sec chico" id="sugiere">Calcular retención</button><p class="nota">Compárala con el comprobante que te dé la plataforma o la empresa; ese es el dato bueno.</p></div>' +
      '<label class="c todo">Nota <small>(opcional)</small><textarea name="nota" rows="2" maxlength="500">' + E(m.nota) + '</textarea></label></div><p class="err" role="alert"></p><div class="pie">' + (nuevo ? '' : '<button type="button" class="btn peligro izq" id="borra">Borrar</button>') + '<button type="button" class="btn sec" id="cancela">Cancelar</button><button class="btn">Guardar</button></div></form>');
    const F = h.querySelector('form'), v = n => F.elements[n], tipo = () => fijo ? m.tipo : F.elements.tipo.value;
    let mano = !nuevo;
    const montos = () => { if (fijo) return { subtotal: m.subtotal, iva: m.iva, gravado: m.gravado }; const t = centavos(v('monto').value), p = +v('tasa').value || 0; if (!(t > 0)) return null; if (v('tasa').value === 'mixta') return { subtotal: m.subtotal, iva: m.iva, gravado: m.gravado }; const s = v('incluye').checked ? Math.round(t / (1 + p / 100)) : t, i = v('incluye').checked ? t - s : CF.dinero.pct(t, p); return { subtotal: s, iva: i, gravado: p ? s : 0 }; };
    const sugiere = () => { const x = montos(); if (!x || tipo() !== 'ingreso') return; const r = CF.sugerirRetencion({ anio: +(v('fechaPago').value || v('fecha').value).slice(0, 4), canal: v('canal').value, cliente: v('cliente').value, regimen: (cfg().regimen || '').startsWith('resico') ? 'resico' : cfg().regimen, servicioProfesional: v('servicio') ? v('servicio').checked : false, ...x }); if (!v('retIsr').disabled) v('retIsr').value = mon(r.isr); if (!v('retIva').disabled) v('retIva').value = mon(r.iva); };
    const pinta = () => { const t = tipo(), x = montos(); h.querySelectorAll('.si-ing').forEach(e => { e.hidden = t !== 'ingreso'; }); h.querySelectorAll('.si-gas').forEach(e => { e.hidden = t !== 'gasto'; }); const k = v('categoria').value || m.categoria; if (v('categoria').dataset.t !== t) { v('categoria').innerHTML = CAT[t].map(z => '<option' + (z === k ? ' selected' : '') + '>' + z + '</option>').join(''); v('categoria').dataset.t = t; } $('#desglose').textContent = x ? 'Sin IVA: ' + pesos(x.subtotal) + '. IVA: ' + pesos(x.iva) + '. Total: ' + pesos(x.subtotal + x.iva) + '.' : ''; };
    F.addEventListener('input', e => { if (['retIsr', 'retIva'].includes(e.target.name)) mano = true; if (!mano) sugiere(); pinta(); });
    $('#sugiere').onclick = () => { mano = false; sugiere(); };
    $('#cancela').onclick = cierra;
    if (!nuevo) $('#borra').onclick = async () => { try { await CF.datos.borrar('movimientos', m.id); cierra(); await carga(); aviso('Movimiento borrado.', 'Deshacer', async () => { await CF.datos.guardar('movimientos', m); await carga(); }); } catch (e) { falla(e); } };
    F.onsubmit = async e => {
      e.preventDefault();
      const er = t => { h.querySelector('.err').textContent = t; }, x = montos(), ri = v('retIsr').value.trim() ? centavos(v('retIsr').value) : 0, rv = v('retIva').value.trim() ? centavos(v('retIva').value) : 0, ing = tipo() === 'ingreso';
      if (!v('concepto').value.trim()) return er('Escribe qué fue.');
      if (!x) return er('Escribe un monto mayor que cero, por ejemplo 1500.50.');
      if (!v('fecha').value) return er('Pon la fecha.');
      if (!fijo && ing && (Number.isNaN(ri) || Number.isNaN(rv) || ri + rv > x.subtotal + x.iva)) return er('Revisa las retenciones: no pueden ser mayores que la venta.');
      const z = { ...m, id: m.id || nuevoId(), tipo: tipo(), concepto: v('concepto').value.trim(), negocio: v('negocio').value, categoria: v('categoria').value, tasa: v('tasa').value, fecha: v('fecha').value, fechaPago: v('fechaPago').value, quien: v('quien').value.trim(), canal: ing ? v('canal').value : 'directo', cliente: v('cliente').value, factura: v('factura').checked, efectivo: !ing && v('efectivo').checked, personal: !ing && v('personal').checked, servicio: ing && !!v('servicio') && v('servicio').checked, retIsr: ing ? (v('retIsr').disabled ? m.retIsr : ri) || 0 : (fijo ? m.retIsr : 0), retIva: ing ? (v('retIva').disabled ? m.retIva : rv) || 0 : (fijo ? m.retIva : 0), nota: v('nota').value.trim(), uuid: m.uuid || '', ...x };
      try { await CF.datos.guardar('movimientos', z); cierra(); const k = CF.mesDe(z.fechaPago || z.fecha); await carga(); aviso(k === S.mes ? 'Guardado.' : 'Guardado en ' + nomMes(k) + '.', k === S.mes ? '' : 'Ver ese mes', () => { S.mes = k; pinta0(); }); } catch (e2) { falla(e2); }
    };
    pinta();
  }

  // --- XML ---
  function formXml() {
    const rfc = cfg().rfc || '';
    const h = hoja('Leer facturas XML', '<p>Elige uno o varios archivos XML. Se leen aquí mismo; no se envían a ningún lado.</p><form novalidate><div class="campos"><label class="c todo">Archivos<input type="file" name="a" accept=".xml,text/xml" multiple></label><label class="c">Negocio<select name="n">' + S.d.negocios.map(n => '<option value="' + E(n.id) + '">' + E(n.nombre) + '</option>').join('') + '</select></label>' + (rfc ? '<p class="nota">Con tu RFC se sabe cuáles son ingresos y cuáles gastos.</p>' : '<label class="c">Estas facturas son<select name="s"><option value="ingreso">Ventas mías (ingresos)</option><option value="gasto">Compras mías (gastos)</option></select></label>') + '</div><p class="err" role="alert"></p><div class="pie"><button type="button" class="btn sec" id="cancela">Cancelar</button><button class="btn">Revisar</button></div></form>');
    $('#cancela').onclick = cierra; const F = h.querySelector('form');
    F.onsubmit = async e => {
      e.preventDefault(); const fs = [...F.elements.a.files]; if (!fs.length) { h.querySelector('.err').textContent = 'Elige al menos un archivo.'; return; }
      try {
        const tx = await Promise.all(fs.map(async f => ({ nombre: f.name, texto: f.size > 4e6 ? 'x'.repeat(4e6) : await f.text() })));
        const r = CF.importarCfdi(tx, S.d.movimientos, { rfc, sentido: F.elements.s ? F.elements.s.value : '', negocio: F.elements.n.value, id: nuevoId }), li = (t, l, cl) => l.length ? '<div class="caja ' + cl + '"><p><b>' + t + '</b></p><ul class="l">' + l.map(x => '<li>' + E(x.archivo ? x.archivo + ': ' + x.motivo : x)).join('') + '</ul></div>' : '';
        hoja('Revisa antes de guardar', (r.nuevos.length ? '<div class="tabla"><table><thead><tr><th>Factura<th>Tipo<th class="d">Total</thead><tbody>' + r.nuevos.map(m => '<tr><td>' + E(m.concepto) + '<br><span class="nota">' + corta(m.fecha) + ', ' + E(m.quien) + '</span><td>' + (m.tipo === 'ingreso' ? 'Ingreso' : 'Gasto') + '<td class="d">' + din(m.subtotal + m.iva)).join('') + '</tbody></table></div>' : '<p>No hay facturas nuevas.</p>') + (r.cambiados.length ? '<p>Se actualizará el pago de ' + r.cambiados.length + (r.cambiados.length === 1 ? ' factura.' : ' facturas.') + '</p>' : '') + li('Ten en cuenta', r.avisos, '') + li('Ya estaban', r.repetidos, 'v') + li('No se pudieron leer', r.errores, 'r') + '<div class="pie"><button class="btn sec" id="cancela">Cancelar</button><button class="btn" id="mete"' + (r.nuevos.length + r.cambiados.length ? '' : ' disabled') + '>Guardar</button></div>');
        $('#cancela').onclick = cierra; $('#mete').onclick = async () => { try { const l = [...r.nuevos, ...r.cambiados]; await CF.datos.guardar('movimientos', l); cierra(); S.mes = CF.mesDe(l[0].fechaPago || l[0].fecha); S.ver = 'movimientos'; S.filtro = 'todos'; await carga(); aviso('Facturas guardadas: ' + r.nuevos.length + '.'); } catch (x) { falla(x); } };
      } catch (x) { falla(x); }
    };
  }

  // --- Impuestos ---
  const cuenta = z => '<div class="tabla"><table class="cuenta"><tbody>' + z.pasos.map(p => '<tr><td>' + E(p.texto) + (p.nota ? '<small>' + E(p.nota) + '</small>' : '') + '<td class="d">' + (typeof p.valor === 'number' ? din(p.valor) : '<span class="n">' + E(p.valor) + '</span>')).join('') + '</tbody></table></div>';
  const fuentes = l => '<ul class="l">' + l.map(f => '<li><a href="' + E(f.url) + '" target="_blank" rel="noopener noreferrer">' + E(f.fuente) + '</a>. ' + E(f.fecha) + '. Revisado el ' + fechaL(f.revisado) + '.' + sello(f.confirmado !== false) + (f.aviso ? '<br>' + E(f.aviso) : '')).join('') + '</ul>';
  // La última fila de IVA es el saldo a favor: se muestra aparte para que el total quede al final.
  const cuentaIva = z => { const p = z.pasos.filter(x => !x.texto.startsWith('Saldo a favor')); return cuenta({ pasos: p }) + (z.favor ? '<div class="caja v"><p>Te queda un saldo a favor de ' + pesos(z.favor) + ' para los siguientes meses.</p></div>' : ''); };
  function impuestos() {
    const cam = CF.caminos(S.d.movimientos, S.mes, cfg()), x = cam.find(y => y.id === (S.camino || cfg().regimen)) || cam.find(y => !y.no.length);
    const k = CF.calendario(+S.mes.slice(0, 4)).find(y => y.id === S.mes);
    return cab('Impuestos', true, '<button class="btn sec" data-act="excel">Excel para el contador</button>') +
      '<div class="fichas">' + cam.map(y => '<button data-act="camino" data-v="' + y.id + '" aria-pressed="' + (y.id === x.id) + '">' + E(y.nombre) + '</button>').join('') + '</div>' +
      (x.no.length ? '<div class="caja r"><p><b>Con tus datos, este camino no se puede usar.</b></p><p>' + x.no.map(E).join('</p><p>') + '</p></div>' : '') + (x.duda.length ? '<div class="caja"><p>' + x.duda.map(E).join('</p><p>') + '</p></div>' : '') +
      '<section class="libro"><div class="aparta"><div><h2>Total estimado por pagar' + sello(x.confirmado) + '</h2><p class="nota">Se paga a más tardar el ' + fechaL(k.fecha) + '. Revísalo con un contador; el programa no presenta declaraciones.</p></div><b class="t">' + pesos(x.pagar) + '</b></div></section>' +
      '<div class="dos"><section class="libro"><h2>ISR</h2>' + cuenta(x.isr) + (x.isr.sobra ? '<div class="caja"><p>Te retuvieron ' + pesos(x.isr.sobra) + ' de más. Pregunta a tu contador cómo recuperarlo.</p></div>' : '') + '<details><summary>Regla y fuente</summary>' + fuentes(x.isr.fuentes) + '</details></section><section class="libro"><h2>IVA</h2>' + cuentaIva(x.iva) + '<details><summary>Regla y fuente</summary>' + fuentes(x.iva.fuentes) + '</details></section></div>';
  }

  // --- Comparar ---
  function tablaSim() {
    const s = S.sim, l = CF.simular({ ...s, socio: cfg().socio }), libres = l.filter(x => !x.no.length), mejor = libres.length ? libres.reduce((a, b) => b.total < a.total ? b : a) : null;
    return '<div class="tabla"><table class="apila"><thead><tr><th>Camino<th class="d">ISR del año<th class="d">IVA del año<th class="d">Impuestos<th class="d">Te queda</thead><tbody>' + l.map(x => '<tr class="' + (x.no.length ? 'off' : '') + '"><td><b>' + E(x.nombre) + '</b>' + (x === mejor && libres.length > 1 ? ' <span class="marca2">Menos impuestos</span>' : '') + (x.no.length ? ' <span class="marca2 r">No aplica</span>' : '') + sello(x.confirmado) + [...x.no, ...x.duda].map(t => '<br><span class="nota">' + E(t) + '</span>').join('') + '<td class="d" data-t="ISR del año">' + din(x.isr) + '<td class="d" data-t="IVA del año">' + din(x.iva) + '<td class="d" data-t="Impuestos">' + din(x.total) + '<td class="d" data-t="Te queda">' + din(x.queda)).join('') + '</tbody></table></div>';
  }
  function comparar() {
    if (!S.sim) S.sim = { anio: 2027, ventas: c(30000), gastos: c(10000), pctPlataforma: cfg().usaPlataformas ? 50 : 0, sueldo: cfg().sueldo || 0 };
    const cam = CF.caminos(S.d.movimientos, S.mes, cfg()), s = S.sim, anios = Object.keys(CF.tasas);
    return cab('Comparar', false) +
      '<section class="libro"><h2>¿Y si vendo…?</h2><p class="nota">Pon cantidades aproximadas. Supone 12 meses iguales, todo con IVA de 16 % y gastos con factura.</p><form id="sim" novalidate><div class="campos"><label class="c">Ventas al mes, sin IVA<input class="n" name="ventas" inputmode="decimal" value="' + s.ventas / 100 + '"></label><label class="c">Gastos al mes, sin IVA<input class="n" name="gastos" inputmode="decimal" value="' + s.gastos / 100 + '"></label><label class="c">¿Cuánto vendes por Mercado Libre u otra plataforma? <small>(de 0 a 100 %)</small><input class="n" name="pct" type="number" min="0" max="100" value="' + s.pctPlataforma + '"></label><label class="c">Sueldo al año, antes de impuestos<input class="n" name="sueldo" inputmode="decimal" value="' + s.sueldo / 100 + '"></label><label class="c">Año<select name="anio">' + anios.map(a => '<option' + (+a === s.anio ? ' selected' : '') + '>' + a + '</option>').join('') + '</select></label></div></form><div id="ts" aria-live="polite">' + tablaSim() + '</div><p class="nota">Pagar menos no es lo único que cuenta: también importan los requisitos, los avisos y si tus clientes piden factura. El programa no decide por ti.</p></section>' +
      '<section class="libro"><div class="cab"><h2>Con tus datos de ' + nomMes(S.mes) + '</h2><div class="mes"><button data-act="mes" data-v="-1" aria-label="Mes anterior">' + I('izq') + '</button><span>' + nomMes(S.mes) + '</span><button data-act="mes" data-v="1" aria-label="Mes siguiente">' + I('der') + '</button></div></div><div class="tabla"><table class="apila"><thead><tr><th>Camino<th class="d">ISR<th class="d">IVA<th class="d">Ya retenido<th class="d">Por pagar</thead><tbody>' + cam.map(x => '<tr class="' + (x.no.length ? 'off' : '') + '"><td><b>' + E(x.nombre) + '</b>' + (x.no.length ? ' <span class="marca2 r">No aplica</span>' : x.duda.length ? ' <span class="marca2 o">Confirmar</span>' : '') + sello(x.confirmado) + '<td class="d" data-t="ISR">' + din(x.isr.causado) + '<td class="d" data-t="IVA">' + din(x.iva.causado) + '<td class="d" data-t="Ya retenido">' + din(x.id === 'actividad' ? CF.sumas(delMes(), CF.tasasDe(+S.mes.slice(0, 4))).retIsr + x.iva.retenido : x.isr.retenido + x.iva.retenido) + '<td class="d" data-t="Por pagar">' + din(x.pagar)).join('') + '</tbody></table></div><p class="nota">«Por pagar» ya toma en cuenta saldos a favor y pagos anteriores.</p></section>';
  }

  // --- Más: calendario, aprende y ajustes ---
  function calendario() {
    const a = +S.mes.slice(0, 4), dx = CF.diasExtra(cfg().rfc), h = cfg().hechas || [];
    return cab('Calendario ' + a, false, '<button class="btn sec" data-act="anio" data-v="-1">Año anterior</button><button class="btn sec" data-act="anio" data-v="1">Año siguiente</button>') + '<div class="caja"><p>Usa el día 17 como tu fecha límite.' + (dx ? ' Un decreto de 2013 da ' + dx + (dx === 1 ? ' día hábil extra' : ' días hábiles extra') + ' por tu RFC; confirma con tu contador que te aplica antes de usarlos.' : '') + ' Las fechas sirven si ya estás dado de alta con un negocio.</p></div><section class="libro"><div class="tabla"><table><thead><tr><th>Fecha<th>Qué toca<th>Lista</thead><tbody>' +
      CF.calendario(a).map(x => '<tr class="' + (h.includes(x.id) ? 'off' : '') + '"><td>' + fechaL(x.fecha) + '<td>' + E(x.titulo) + (x.tipo === 'anual' ? '<br><span class="nota">Se presenta en abril. En RESICO puede no ser necesaria por esos ingresos (regla 3.13.7).</span>' : '') + '<td><label class="k"><input type="checkbox" data-act="hecha" data-v="' + x.id + '" aria-label="Lista: ' + E(x.titulo) + '"' + (h.includes(x.id) ? ' checked' : '') + '></label>').join('') + '</tbody></table></div></section>';
  }
  const aprende = () => cab('Aprende', false) + '<section class="libro">' + CF.aprende.map(x => '<details><summary>' + E(x[0]) + '</summary><p>' + E(x[1]) + '</p><p class="nota">Fuente: <a href="' + E(x[3]) + '" target="_blank" rel="noopener noreferrer">' + E(x[2]) + '</a></p></details>').join('') + '</section><section class="libro"><h2>Pregúntale al contador</h2><p>Esto no se pudo confirmar en una fuente oficial:</p><ul class="l"><li>' + CF.pendientes.map(E).join('</li><li>') + '</li></ul></section>';
  function ajustes() {
    const k = cfg();
    return cab('Ajustes', false) + cuentaNube() + '<section class="libro"><h2>Negocios</h2>' + S.d.negocios.map(n => '<form class="fila" data-neg="' + E(n.id) + '"><input name="nombre" maxlength="60" aria-label="Nombre del negocio" value="' + E(n.nombre) + '"><button class="btn sec chico">Guardar nombre</button><button type="button" class="btn peligro chico" data-act="quitaneg" data-v="' + E(n.id) + '">Quitar</button></form>').join('') + '<form class="fila" data-neg=""><input name="nombre" maxlength="60" aria-label="Negocio nuevo" placeholder="Nombre del negocio nuevo"><button class="btn sec chico">Agregar negocio</button></form></section>' +
      '<section class="libro"><h2>Tu situación</h2><form id="sit" novalidate><div class="campos"><label class="c">Régimen de tu negocio<select name="regimen">' + Object.entries(REG).map(([a, b]) => '<option value="' + a + '"' + ((k.regimen || '') === a ? ' selected' : '') + '>' + b + '</option>').join('') + '</select></label><label class="c">Sueldo al año, antes de impuestos<input class="n" name="sueldo" inputmode="decimal" value="' + (k.sueldo || 0) / 100 + '"></label><label class="c todo">RFC <small>(opcional; solo para saber si una factura XML es tuya)</small><input name="rfc" maxlength="13" autocomplete="off" autocapitalize="characters" value="' + E(k.rfc) + '"></label><div class="todo"><label class="k"><input type="checkbox" name="usaPlataformas"' + (k.usaPlataformas ? ' checked' : '') + '><span>Vendo o venderé por Mercado Libre u otra plataforma</span></label><label class="k"><input type="checkbox" name="socio"' + (k.socio ? ' checked' : '') + '><span>Soy socio o accionista de una empresa</span></label></div></div><p class="err" role="alert"></p><button class="btn">Guardar</button><p class="nota">Nunca escribas aquí contraseñas del SAT ni de la e.firma. El programa no las necesita.</p></form></section>' +
      '<section class="libro"><h2>Respaldo</h2><p>' + (CF.nube.dentro() ? 'Tus datos también están en tu cuenta. Un respaldo te protege si borras algo por error.' : 'Tus datos están solo en este navegador. Si borras los datos del navegador o se daña el aparato, se pierden.') + '</p><p>' + (k.respaldo ? 'Último respaldo: ' + fechaL(k.respaldo) + '.' : 'Todavía no haces ningún respaldo.') + '</p><div class="fila"><button class="btn" data-act="respaldar">Guardar respaldo</button><button class="btn sec" data-act="restaurar">Abrir un respaldo</button></div><p class="nota">El archivo queda cerrado con una contraseña. Si la olvidas, nadie puede abrirlo. También sirve para pasar tus datos a otro aparato.</p></section>' +
      '<section class="libro"><h2>Mes de ejemplo</h2><p>Un mes inventado, separado de tus datos.</p><button class="btn sec" data-act="demo">' + (S.demo ? 'Volver a mis datos' : 'Ver el ejemplo') + '</button></section>';
  }
  // --- Cuenta ---
  const cuantos = n => n + (n === 1 ? ' cambio' : ' cambios');
  function estadoNube() {
    const n = CF.nube, p = n.pendientes;
    if (!n.lista) return ['', 'Solo en este aparato'];
    if (!n.dentro()) return n.estado === 'caduca' ? ['mal', 'Vuelve a entrar'] : ['', 'Entrar a mi cuenta'];
    return { subiendo: ['va', 'Sincronizando…'], aldia: ['ok', 'Al día'], local: ['va', 'Sincronizando…'], sinred: ['no', p ? 'Sin internet, ' + p + ' por subir' : 'Sin internet'], caduca: ['mal', 'Vuelve a entrar'], ajena: ['mal', 'Otra cuenta'], sinpermiso: ['mal', 'Sin permiso'] }[n.estado] || ['mal', 'No se pudo subir'];
  }
  const chip = () => { const e = estadoNube(); return '<button class="chip ' + e[0] + '" data-act="cuenta">' + e[1] + '</button>'; };
  function cuentaNube() {
    const n = CF.nube; if (!n.lista) return '';
    if (!n.dentro()) return '<section class="libro"><h2>Tu cuenta</h2><p>Entra para ver lo mismo en tu teléfono y en tu computadora. Lo que ya registraste aquí se sube a tu cuenta.</p><button class="btn" data-act="entrar">Entrar a mi cuenta</button></section>' + instala();
    const que = { aldia: 'Todo está guardado en tu cuenta.', subiendo: 'Se están revisando los cambios.', sinred: 'Puedes seguir trabajando. ' + (n.pendientes ? cuantos(n.pendientes) + ' se subirán' : 'Lo que registres se subirá') + ' cuando haya internet.', caduca: 'Tu sesión venció. Entra otra vez para subir ' + cuantos(n.pendientes) + '.', ajena: 'Los datos de este aparato son de otra cuenta. Cierra la sesión y entra con la correcta.', sinpermiso: 'Esta cuenta no tiene permiso para usar el programa.' }[n.estado] || 'No se pudo subir: ' + n.error;
    return '<section class="libro"><h2>Tu cuenta</h2><p><b>' + E(n.correo) + '</b></p><p>' + E(que) + '</p><div class="fila">' + (n.estado === 'caduca' ? '<button class="btn" data-act="entrar">Entrar otra vez</button>' : '<button class="btn" data-act="sincroniza">Sincronizar ahora</button>') + '<button class="btn sec" data-act="salir">Cerrar sesión</button></div></section>' + instala();
  }
  let porInstalar = null;
  function instala() {
    if (matchMedia('(display-mode: standalone)').matches || navigator.standalone || !/^https?:$/.test(location.protocol)) return '';
    const ios = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    return '<section class="libro"><h2>Instalar como app</h2>' + (porInstalar ? '<p>Queda con su propio icono y abre sin internet.</p><button class="btn" data-act="instalar">Instalar</button>' : ios ? '<p>En Safari toca Compartir y luego «Agregar a inicio».</p>' : '<p>Abre el menú del navegador y elige «Instalar» o «Agregar a pantalla principal».</p>') + '</section>';
  }
  function entrar() {
    const h = hoja('Entrar a mi cuenta', '<form novalidate><div class="campos"><label class="c todo">Correo<input type="email" name="correo" autocomplete="username" autocapitalize="none" value="' + E(CF.nube.correo) + '"></label><label class="c todo">Contraseña<input type="password" name="clave" autocomplete="current-password"></label><label class="c todo" hidden>Código de 6 números de tu app de verificación<input name="codigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></label></div><p class="err" role="alert"></p><p class="nota">No es la contraseña del SAT.</p><div class="pie"><button type="button" class="btn sec" id="cancela">Cancelar</button><button class="btn" id="va">Entrar</button></div></form>'), F = h.querySelector('form'), v = F.elements, er = h.querySelector('.err');
    let paso2 = false; $('#cancela').onclick = cierra;
    F.onsubmit = async e => {
      e.preventDefault(); if ($('#va').disabled) return; er.textContent = '';
      if (!paso2 && (!v.correo.value.trim() || !v.clave.value)) { er.textContent = 'Escribe tu correo y tu contraseña.'; return; }
      $('#va').disabled = true;
      try {
        const r = paso2 ? await CF.nube.codigo(v.codigo.value.trim()) : await CF.nube.entrar(v.correo.value.trim(), v.clave.value);
        if (r === 'codigo') { paso2 = true; v.codigo.closest('label').hidden = false; v.correo.closest('label').hidden = v.clave.closest('label').hidden = true; v.codigo.focus(); return; }
        cierra(); if (S.demo) await abre(false); else await carga(); aviso(r === 'aldia' ? 'Listo. Tus datos ya están sincronizados.' : 'Entraste, pero falta sincronizar. Revisa «Tu cuenta».');
      } catch (x) { er.textContent = x.message; } finally { const b = $('#va'); if (b) b.disabled = false; }
    };
  }
  async function salir() {
    await CF.nube.sincroniza(); const p = CF.nube.pendientes;
    if (!await pregunta('¿Cerrar la sesión?', p ? cuantos(p) + ' de este aparato no se han subido y se perderán.' : 'Se quitará la copia de este aparato. Todo sigue en tu cuenta.', p ? 'Cerrar y perder cambios' : 'Cerrar sesión', !!p)) return;
    await CF.nube.salir(); await abre(false); aviso('Sesión cerrada.');
  }
  const mas = () => cab('Más', false) + '<section class="libro barras">' + [['calendario', 'Calendario', 'Fechas de tus declaraciones'], ['aprende', 'Aprende', 'Los impuestos explicados fácil'], ['ajustes', 'Ajustes y cuenta', 'Tu cuenta, negocios, régimen y respaldo']].map(x => '<div class="aparta"><div><h2>' + x[1] + '</h2><p class="nota">' + x[2] + '</p></div><button class="btn sec" data-act="ir" data-v="' + x[0] + '" aria-label="Abrir ' + x[1] + '">Abrir</button></div>').join('') + '</section>';

  function respaldar() {
    const h = hoja('Guardar respaldo', '<form novalidate><div class="campos"><label class="c todo">Contraseña del respaldo <small>(8 caracteres o más; no uses la del SAT)</small><input type="password" name="a" autocomplete="new-password"></label><label class="c todo">Repítela<input type="password" name="b" autocomplete="new-password"></label></div><p class="err" role="alert"></p><p class="nota">Guárdalo fuera del Escritorio si no quieres que suba a OneDrive.</p><div class="pie"><button type="button" class="btn sec" id="cancela">Cancelar</button><button class="btn">Guardar archivo</button></div></form>'), F = h.querySelector('form');
    $('#cancela').onclick = cierra;
    F.onsubmit = async e => { e.preventDefault(); const er = h.querySelector('.err'); if (F.elements.a.value !== F.elements.b.value) { er.textContent = 'Las contraseñas no son iguales.'; return; } try { const k = { ...cfg(), respaldo: hoy() }; const t = await CF.cifrar({ ...S.d, config: k }, F.elements.a.value); baja('respaldo-control-fiscal-' + hoy() + '.json', t, 'application/json'); await CF.datos.guardar('config', k); cierra(); await carga(); aviso('Se descargó el respaldo. Comprueba que esté en tus descargas.'); } catch (x) { er.textContent = x.message; } };
  }
  function restaurar() {
    const h = hoja('Abrir un respaldo', '<form novalidate><div class="campos"><label class="c todo">Archivo<input type="file" name="f" accept=".json,application/json"></label><label class="c todo">Contraseña<input type="password" name="a" autocomplete="off"></label></div><p class="err" role="alert"></p><div class="pie"><button type="button" class="btn sec" id="cancela">Cancelar</button><button class="btn">Revisar</button></div></form>'), F = h.querySelector('form');
    $('#cancela').onclick = cierra;
    F.onsubmit = async e => { e.preventDefault(); const er = h.querySelector('.err'), f = F.elements.f.files[0]; if (!f) { er.textContent = 'Elige el archivo.'; return; } let d; try { d = await CF.descifrar(await f.text(), F.elements.a.value); } catch (x) { er.textContent = x.message; return; }
      const antes = JSON.parse(JSON.stringify(S.d));
      if (await pregunta('¿Cambiar tus datos por los del respaldo?', 'El respaldo tiene ' + d.movimientos.length + ' movimientos y ' + d.negocios.length + ' negocios. Sustituirá los ' + S.d.movimientos.length + ' movimientos que hay aquí.', 'Usar el respaldo', true)) try { await CF.datos.reemplazar(d); await carga(); aviso('Respaldo abierto.', 'Deshacer', async () => { await CF.datos.reemplazar(antes); await carga(); }); } catch (x) { falla(x); } };
  }

  // --- Armazón ---
  const VISTAS = { inicio, movimientos, impuestos, comparar, calendario, aprende, ajustes, mas };
  const angosto = matchMedia('(max-width:820px)');
  const marcaH = '<div class="marca"><img src="icono.svg" alt="">Control fiscal</div>';
  function pinta0(foco) {
    const m = angosto.matches ? [['inicio', 'Resumen'], ['movimientos', 'Movimientos'], ['impuestos', 'Impuestos'], ['comparar', 'Comparar'], ['mas', 'Más']] : [['inicio', 'Resumen'], ['movimientos', 'Movimientos'], ['impuestos', 'Impuestos'], ['comparar', 'Comparar'], ['calendario', 'Calendario'], ['aprende', 'Aprende'], ['ajustes', 'Ajustes']];
    const act = angosto.matches && ['calendario', 'aprende', 'ajustes'].includes(S.ver) ? 'mas' : S.ver;
    $('#menu').innerHTML = marcaH + m.map(x => '<button class="v" data-act="ir" data-v="' + x[0] + '"' + (x[0] === act ? ' aria-current="page"' : '') + '>' + I(x[0]) + '<span>' + x[1] + '</span></button>').join('') + chip();
    $('#barra').innerHTML = marcaH + chip();
    const dias = cfg().respaldo ? (Date.parse(hoy()) - Date.parse(cfg().respaldo)) / 864e5 : 99;
    $('#banda').innerHTML = S.demo ? '<div class="franja"><span><b>Estás viendo un ejemplo.</b> Los datos son inventados.</span><button class="btn sec chico" data-act="demo">Volver a mis datos</button></div>' : S.d.movimientos.length && !CF.nube.dentro() && dias >= 7 ? '<div class="franja"><span>' + (dias === 99 ? 'Todavía no tienes respaldo de tus datos.' : 'Tu último respaldo ya tiene ' + Math.floor(dias) + ' días.') + '</span><button class="btn sec chico" data-act="respaldar">Guardar respaldo</button></div>' : '';
    $('#contenido').innerHTML = VISTAS[S.ver]();
    document.querySelectorAll('[data-w]').forEach(e => e.style.setProperty('--w', e.dataset.w + '%'));
    if (foco) { scrollTo(0, 0); $('#contenido').focus({ preventScroll: true }); }
  }
  async function carga() { S.d = await CF.datos.leer(); pinta0(); }
  async function abre(demo) {
    await CF.datos.abrir(demo ? 'control-fiscal-ejemplo' : 'control-fiscal'); S.demo = demo; S.camino = ''; S.sim = null; S.busca = ''; S.filtro = 'todos';
    if (demo) { await CF.datos.reemplazar(CF.ejemplo()); S.mes = '2027-01'; } else S.mes = hoy().slice(0, 7);
    S.d = await CF.datos.leer();
    if (!S.d.negocios.length) { await CF.datos.guardar('negocios', { id: 'negocio-1', nombre: 'Atelier' }); if (!Object.keys(cfg()).some(k => k !== 'id')) await CF.datos.guardar('config', { id: 'config', usaPlataformas: true }); S.d = await CF.datos.leer(); }
    S.ver = 'inicio'; pinta0(true);
  }
  const ACT = {
    ir: v => { S.ver = v; pinta0(true); }, mes: v => { S.mes = suma(S.mes, +v); pinta0(); }, anio: v => { S.mes = suma(S.mes, 12 * v); pinta0(); },
    filtro: v => { S.filtro = v; pinta0(); }, camino: v => { S.camino = v; pinta0(); }, nuevo: () => formMov(), editar: v => formMov(S.d.movimientos.find(m => m.id === v)), xml: formXml,
    cuenta: () => { if (CF.nube.lista && (!CF.nube.dentro() || CF.nube.estado === 'caduca')) return entrar(); S.ver = 'ajustes'; pinta0(true); }, entrar, salir, sincroniza: () => CF.nube.sincroniza(), instalar: async () => { const p = porInstalar; porInstalar = null; if (p) await p.prompt(); pinta0(); },
    demo: () => abre(!S.demo), respaldar, restaurar, salto: () => $('#contenido').focus(),
    excel: () => { baja((S.demo ? 'EJEMPLO-' : '') + 'control-fiscal-' + S.mes + '.xlsx', CF.libroContador(S.d.movimientos, S.d.negocios, S.mes, cfg()), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); aviso('Se descargó el Excel.'); },
    hecha: async v => { const h = new Set(cfg().hechas || []); h.has(v) ? h.delete(v) : h.add(v); await CF.datos.guardar('config', { ...cfg(), hechas: [...h] }); await carga(); },
    quitaneg: async v => { const n = S.d.movimientos.filter(m => m.negocio === v).length; if (n) return aviso('Ese negocio tiene ' + n + ' movimientos. Pásalos a otro negocio primero.'); if (S.d.negocios.length < 2) return aviso('Debe quedar al menos un negocio.'); if (await pregunta('¿Quitar este negocio?', '«' + nom(v) + '» no tiene movimientos.', 'Quitar', true)) { await CF.datos.borrar('negocios', v); await carga(); } }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.tagName === 'A') e.preventDefault(); const act = b.dataset.act, v = b.dataset.v; Promise.resolve(ACT[act](v)).then(() => { if (act === 'mes' || act === 'filtro' || act === 'camino') { const z = [...document.querySelectorAll('[data-act="' + act + '"]')].find(x => x.dataset.v === v); if (z) z.focus({ preventScroll: true }); } }).catch(falla); });
  document.addEventListener('submit', async e => {
    e.preventDefault(); const F = e.target;
    try {
      if (F.dataset.neg != null) { const t = F.elements.nombre.value.trim(); if (!t) return aviso('Escribe el nombre del negocio.'); if (S.d.negocios.some(n => n.id !== F.dataset.neg && n.nombre.toLowerCase() === t.toLowerCase())) return aviso('Ya hay un negocio con ese nombre.'); await CF.datos.guardar('negocios', { id: F.dataset.neg || nuevoId(), nombre: t }); await carga(); aviso('Negocio guardado.'); }
      if (F.id === 'sit') { const v = F.elements, r = v.rfc.value.toUpperCase().trim(), s = centavos(v.sueldo.value || '0'), er = F.querySelector('.err'); if (r && !/^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/.test(r)) { er.textContent = 'Revisa el RFC: debe tener 13 caracteres (12 si es empresa).'; return; } if (Number.isNaN(s)) { er.textContent = 'Revisa el sueldo.'; return; } S.camino = ''; S.sim = null; await CF.datos.guardar('config', { ...cfg(), regimen: v.regimen.value, sueldo: s, rfc: r, usaPlataformas: v.usaPlataformas.checked, socio: v.socio.checked }); await carga(); aviso('Guardado.'); }
    } catch (x) { falla(x); }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'busca') { S.busca = e.target.value; const t = document.createElement('div'); t.innerHTML = movimientos(); $('#lista').replaceWith(t.querySelector('#lista')); }
    const F = e.target.form; if (F && F.id === 'sim') { const v = F.elements, a = centavos(v.ventas.value || '0'), b = centavos(v.gastos.value || '0'), s = centavos(v.sueldo.value || '0'), p = +v.pct.value; if ([a, b, s].some(Number.isNaN) || !(p >= 0 && p <= 100)) { $('#ts').innerHTML = '<p class="err">Revisa las cantidades: solo números, y el porcentaje de 0 a 100.</p>'; return; } S.sim = { anio: +v.anio.value, ventas: a, gastos: b, sueldo: s, pctPlataforma: p }; $('#ts').innerHTML = tablaSim(); }
  });
  angosto.addEventListener('change', () => pinta0());
  // Llegó algo de otro aparato o cambió el estado: se actualiza sin interrumpir lo que se esté escribiendo.
  let falta = false;
  const ocupado = () => $('#hoja').open || (document.activeElement && document.activeElement.matches('main input:not([type=checkbox]), main select, main textarea'));
  async function refresca() { if (ocupado()) { falta = true; return; } falta = false; if (S.demo) return; const y = scrollY; await carga(); scrollTo(0, y); }
  CF.nube.alCambiar = async datos => { document.querySelectorAll('.chip').forEach(c => { c.outerHTML = chip(); }); if (datos || (S.ver === 'ajustes' && !S.demo)) await refresca(); };
  $('#hoja').addEventListener('close', () => { if (falta) setTimeout(refresca, 50); });
  document.addEventListener('focusout', () => { if (falta) setTimeout(refresca, 50); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); porInstalar = e; if (S.ver === 'ajustes' && !ocupado()) pinta0(); });
  abre(false).then(CF.nube.arranca).catch(e => { $('#contenido').innerHTML = '<div class="caja r"><p><b>No se pudieron abrir tus datos.</b></p><p>' + E(e.message) + '</p><p>Este navegador puede tener bloqueado el guardado. Prueba con Chrome o Edge, fuera de una ventana privada.</p></div>'; });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  // Instalar y abrir sin internet solo hace falta cuando el programa está en una página, no al abrirlo desde el disco.
  if (/^https?:$/.test(location.protocol)) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); if ('serviceWorker' in navigator) { const habia = navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) aviso('Hay una versión nueva.', 'Actualizar', () => location.reload()); }); navigator.serviceWorker.register('sw.js').catch(() => {}); } }
})(globalThis);
