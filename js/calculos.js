/* CÁLCULOS. No toca pantalla ni datos guardados: recibe movimientos y devuelve cuentas explicadas.
   Todo el dinero va en CENTAVOS enteros para no perder centavos. */
(function (g) {
  'use strict';
  const CF = g.CF = g.CF || {};
  const c = p => Math.round(Number(p) * 100);
  const pct = (cent, p) => { const v = cent * p / 100; return Math.sign(v) * Math.round(Math.abs(v) + 1e-7); };
  const suma = (l, f) => l.reduce((s, x) => s + (f(x) || 0), 0);
  const mesDe = f => String(f || '').slice(0, 7);
  const pesos = x => (x < 0 ? '-$' : '$') + (Math.abs(x) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  CF.dinero = { c, pct, pesos };
  CF.mesDe = mesDe;

  // --- Tarifas ---
  CF.isrTarifa = function (base, tabla) {
    if (base <= 0) return { isr: 0, limite: 0, cuota: 0, tasa: 0, excedente: 0 };
    let r = tabla[0];
    for (const x of tabla) if (base >= c(x[0])) r = x;
    const excedente = Math.max(0, base - c(r[0]));
    return { isr: c(r[1]) + pct(excedente, r[2]), limite: c(r[0]), cuota: c(r[1]), tasa: r[2], excedente };
  };
  CF.tasaResico = function (ingreso, t) {
    for (const [hasta, tasa] of t.tramos) if (ingreso <= c(hasta)) return tasa;
    return t.tramos[t.tramos.length - 1][1];
  };

  // --- Qué cuenta y qué no ---
  // Un gasto baja el ISR solo si está pagado, tiene factura, es del negocio, no es equipo y no fue en efectivo arriba del límite.
  CF.motivoNoDeducible = function (m, t) {
    if (!m.factura) return 'no tiene factura';
    if (m.personal) return 'es gasto personal';
    if (m.efectivo && m.subtotal + m.iva > c(t.actividad.efectivoMaximo)) return 'se pagó en efectivo y pasa de ' + pesos(c(t.actividad.efectivoMaximo));
    return '';
  };
  const esInversion = m => m.categoria === 'Equipo e inversión';
  const pagado = m => !!m.fechaPago;
  const gravado = m => m.gravado != null ? m.gravado : (m.iva ? m.subtotal : 0);

  CF.sumas = function (movs, t) {
    const ing = movs.filter(m => m.tipo === 'ingreso' && pagado(m));
    const gas = movs.filter(m => m.tipo === 'gasto' && pagado(m));
    const sirve = gas.filter(m => !CF.motivoNoDeducible(m, t));
    const plat = ing.filter(m => m.canal === 'plataforma');
    return {
      ingresos: suma(ing, m => m.subtotal), gravados: suma(ing, gravado), ivaCobrado: suma(ing, m => m.iva),
      plataforma: suma(plat, m => m.subtotal), platGravados: suma(plat, gravado), platIva: suma(plat, m => m.iva),
      directo: suma(ing, m => m.subtotal) - suma(plat, m => m.subtotal),
      gastosTotal: suma(gas, m => m.subtotal), deducibles: suma(sirve.filter(m => !esInversion(m)), m => m.subtotal),
      inversion: suma(sirve.filter(esInversion), m => m.subtotal),
      ivaAcreditable: suma(sirve, m => m.iva), ivaNoAcreditable: suma(gas, m => m.iva) - suma(sirve, m => m.iva),
      retIsr: suma(ing, m => m.retIsr), retIva: suma(ing, m => m.retIva),
      retIsrPlat: suma(plat, m => m.retIsr), retIvaPlat: suma(plat, m => m.retIva),
      sinFactura: ing.filter(m => !m.factura).length, exentos: ing.filter(m => m.tasa === 'exento').length,
      descartados: gas.filter(m => CF.motivoNoDeducible(m, t)).map(m => ({ m, motivo: CF.motivoNoDeducible(m, t) }))
    };
  };
  const delMes = (movs, ym) => movs.filter(m => mesDe(m.fechaPago) === ym);
  const hasta = (movs, ym) => movs.filter(m => m.fechaPago && mesDe(m.fechaPago) <= ym && m.fechaPago.slice(0, 4) === ym.slice(0, 4));
  const paso = (texto, valor, nota) => ({ texto, valor, nota });
  const src = t => ({ fuente: t.fuente, url: t.url, fecha: t.fecha, revisado: t.revisado, confirmado: t.confirmado, aviso: t.aviso });

  // --- ISR ---
  CF.isrResico = function (movs, ym) {
    const t = CF.tasasDe(+ym.slice(0, 4)), s = CF.sumas(delMes(movs, ym), t);
    const base = Math.max(0, s.ingresos), tasa = CF.tasaResico(base, t.resico), causado = pct(base, tasa);
    const pagar = Math.max(0, causado - s.retIsr);
    return { causado, retenido: s.retIsr, pagar, base, tasa, sobra: Math.max(0, s.retIsr - causado),
      pasos: [
        paso('Lo que cobraste en el mes, sin IVA', s.ingresos, 'Los gastos no se restan en RESICO.'),
        paso('Porcentaje que te toca por ese monto', tasa + ' %', 'Se aplica a todo el ingreso, no solo a una parte.'),
        paso('ISR del mes', causado, pesos(base) + ' × ' + tasa + ' %'),
        paso('Menos: ISR que ya te retuvieron', -s.retIsr),
        paso('ISR estimado por pagar', pagar)],
      fuentes: [src(t.resico)] };
  };

  CF.isrActividad = function (movs, ym) {
    const anio = ym.slice(0, 4), mes = +ym.slice(5), t = CF.tasasDe(+anio);
    let pagosPrevios = 0, r;
    for (let n = 1; n <= mes; n++) {
      const k = anio + '-' + String(n).padStart(2, '0'), s = CF.sumas(hasta(movs, k), t);
      const base = Math.max(0, s.ingresos - s.deducibles), z = CF.isrTarifa(base, t.actividad.tarifa.meses[n]);
      const pagar = Math.max(0, z.isr - pagosPrevios - s.retIsr);
      r = { s, base, z, pagar, previos: pagosPrevios };
      pagosPrevios += pagar;
    }
    const { s, base, z, pagar, previos } = r;
    // El ISR «del mes» es lo que aumentó el impuesto acumulado contra el mes anterior.
    let antes = 0;
    if (mes > 1) {
      const k = anio + '-' + String(mes - 1).padStart(2, '0'), p = CF.sumas(hasta(movs, k), t);
      antes = CF.isrTarifa(Math.max(0, p.ingresos - p.deducibles), t.actividad.tarifa.meses[mes - 1]).isr;
    }
    const fuentes = [src(t.actividad), { ...src(t.actividad.tarifa), confirmado: t.actividad.confirmado }];
    return { causado: z.isr - antes, acumulado: z.isr, retenido: s.retIsr, pagar, base, tasa: z.tasa,
      pasos: [
        paso('Lo que has cobrado de enero a este mes, sin IVA', s.ingresos),
        paso('Menos: gastos con factura, pagados en ese periodo', -s.deducibles, s.inversion ? 'No incluye ' + pesos(s.inversion) + ' de equipo: se resta poco a poco cada año. Pregunta el porcentaje a tu contador.' : ''),
        paso('Ganancia acumulada', s.ingresos - s.deducibles),
        paso('Límite inferior de tu renglón en la tarifa', z.limite, 'Tarifa acumulada del mes ' + mes + '.'),
        paso('Excedente × ' + z.tasa + ' %', pct(z.excedente, z.tasa), pesos(z.excedente) + ' × ' + z.tasa + ' %'),
        paso('Más: cuota fija', z.cuota),
        paso('ISR acumulado del año', z.isr),
        paso('Menos: pagos de meses anteriores (estimados)', -previos, 'El programa supone que los pagaste.'),
        paso('Menos: ISR que ya te retuvieron en el año', -s.retIsr),
        paso('ISR estimado por pagar', pagar)],
      fuentes };
  };

  CF.isrPlataformas = function (movs, ym) {
    const t = CF.tasasDe(+ym.slice(0, 4)), s = CF.sumas(delMes(movs, ym), t), base = Math.max(0, s.ingresos);
    const causado = pct(base, t.plataformas.isr), pagar = Math.max(0, causado - s.retIsr);
    return { causado, retenido: s.retIsr, pagar, base, tasa: t.plataformas.isr,
      pasos: [
        paso('Lo que cobraste en el mes, sin IVA', s.ingresos, 'Los gastos no se restan.'),
        paso('ISR: ' + t.plataformas.isr + ' %', causado, pesos(base) + ' × ' + t.plataformas.isr + ' %'),
        paso('Menos: ISR que ya te retuvo la plataforma', -s.retIsr),
        paso('ISR estimado por pagar', pagar)],
      fuentes: [src(t.plataformas)] };
  };

  // --- IVA ---
  CF.ivaNormal = function (movs, ym) {
    const meses = [...new Set(movs.filter(m => m.fechaPago && mesDe(m.fechaPago) <= ym).map(m => mesDe(m.fechaPago)).concat(ym))].sort();
    let favor = 0, r;
    for (const k of meses) {
      const s = CF.sumas(delMes(movs, k), CF.tasasDe(+k.slice(0, 4))), neto = s.ivaCobrado - s.ivaAcreditable - s.retIva;
      const usa = neto > 0 ? Math.min(favor, neto) : 0, pagar = Math.max(0, neto - usa);
      r = { s, neto, previo: favor, usa, pagar };
      favor = favor - usa + Math.max(0, -neto);
      r.favor = favor;
    }
    const t = CF.tasasDe(+ym.slice(0, 4)), s = r.s;
    return { causado: s.ivaCobrado - s.ivaAcreditable, retenido: s.retIva, pagar: r.pagar, favor: r.favor,
      pasos: [
        paso('IVA que cobraste a tus clientes', s.ivaCobrado),
        paso('Menos: IVA que pagaste en gastos con factura', -s.ivaAcreditable, s.ivaNoAcreditable ? 'No se pudo restar ' + pesos(s.ivaNoAcreditable) + ' por gastos que no cumplen requisitos.' : ''),
        paso('Menos: IVA que ya te retuvieron', -s.retIva),
        paso('Menos: saldo a favor de meses anteriores', -r.usa),
        paso('IVA estimado por pagar', r.pagar),
        paso('Saldo a favor para los siguientes meses', r.favor)],
      fuentes: [src(t.iva)] };
  };
  CF.iva7 = function (movs, ym) {
    const t = CF.tasasDe(+ym.slice(0, 4));
    if (!t.iva7) return null;
    const s = CF.sumas(delMes(movs, ym), t), causado = pct(Math.max(0, s.gravados), t.iva7.tasa), pagar = Math.max(0, causado - s.retIva);
    return { causado, retenido: s.retIva, pagar, favor: 0,
      pasos: [
        paso('Lo que cobraste con IVA (sin contar el IVA)', s.gravados),
        paso('IVA: ' + t.iva7.tasa + ' %', causado, 'El IVA de tus gastos no se resta. Al cliente le sigues cobrando la tasa normal.'),
        paso('Menos: IVA que ya te retuvieron', -s.retIva),
        paso('IVA estimado por pagar', pagar)],
      fuentes: [src(t.iva7)] };
  };
  CF.ivaPlataformas = function (movs, ym) {
    const t = CF.tasasDe(+ym.slice(0, 4)), s = CF.sumas(delMes(movs, ym), t), dir = Math.max(0, s.gravados - s.platGravados);
    const directo = pct(dir, t.plataformas.ivaDefinitivo), otras = s.retIva - s.retIvaPlat, pagar = Math.max(0, directo - otras);
    return { causado: s.retIvaPlat + directo, retenido: s.retIva, pagar, favor: 0,
      pasos: [
        paso('IVA que te retuvo la plataforma', s.retIvaPlat, 'Se toma como pago final de esas ventas.'),
        paso('Ventas cobradas directo con IVA', dir),
        paso('IVA de esas ventas: ' + t.plataformas.ivaDefinitivo + ' %', directo, 'El IVA de tus gastos no se resta.'),
        paso('IVA estimado por pagar', pagar)],
      fuentes: [src(t.plataformas)] };
  };

  // --- ¿Se puede usar cada camino? ---
  CF.caminos = function (movs, ym, cfg) {
    cfg = cfg || {};
    const anio = ym.slice(0, 4), t = CF.tasasDe(+anio), s = CF.sumas(hasta(movs, ym), t);
    const dias = Math.round((Date.UTC(+anio, +ym.slice(5), 0) - Date.UTC(+anio, 0, 0)) / 864e5);
    const proy = Math.round(s.ingresos / dias * 365);
    const hayPlat = s.plataforma > 0 || !!cfg.usaPlataformas, noResico = [], noPlat = [], dudaPlat = [];
    if (cfg.socio) noResico.push('Ser socio o accionista de una empresa normalmente te deja fuera de RESICO.');
    if (hayPlat) noResico.push('Vendes por una plataforma (como Mercado Libre). La regla 3.13.3 de 2026 dice que entonces tus demás ingresos del negocio no pueden ir en RESICO.');
    if (s.ingresos > c(t.resico.tope)) noResico.push('Pasaste el tope de ' + pesos(c(t.resico.tope)) + ' al año.');
    if (!hayPlat) noPlat.push('Solo aplica si vendes por una plataforma.');
    if (s.ingresos > c(t.plataformas.topeDefinitivo)) noPlat.push('Pasaste ' + pesos(c(t.plataformas.topeDefinitivo)) + ' al año.');
    if (s.directo > 0) dudaPlat.push('También vendes directo (web, redes o en persona). Confirma con un contador si esas ventas caben en esta opción.');
    if (proy > c(t.plataformas.topeDefinitivo) && s.ingresos <= c(t.plataformas.topeDefinitivo)) dudaPlat.push('A este ritmo pasarías ' + pesos(c(t.plataformas.topeDefinitivo)) + ' al año.');
    const l = [
      { id: 'resico', nombre: 'RESICO', isr: CF.isrResico(movs, ym), iva: CF.ivaNormal(movs, ym), no: noResico, duda: [] },
      { id: 'actividad', nombre: 'Actividad Empresarial', isr: CF.isrActividad(movs, ym), iva: CF.ivaNormal(movs, ym), no: [], duda: [] },
      { id: 'plataformas', nombre: 'Plataformas, pago final', isr: CF.isrPlataformas(movs, ym), iva: CF.ivaPlataformas(movs, ym), no: noPlat, duda: dudaPlat }];
    if (t.iva7) l.splice(1, 0, { id: 'resico7', nombre: 'RESICO con IVA al ' + t.iva7.tasa + ' %', isr: CF.isrResico(movs, ym), iva: CF.iva7(movs, ym), no: noResico, duda: [] });
    for (const x of l) { x.causado = x.isr.causado + x.iva.causado; x.pagar = x.isr.pagar + x.iva.pagar; x.confirmado = [...x.isr.fuentes, ...x.iva.fuentes].every(f => f.confirmado !== false); }
    return l;
  };

  // --- Simulador anual: todo parejo durante 12 meses, en centavos por mes y sin IVA ---
  CF.simular = function (d) {
    const t = CF.tasasDe(d.anio), V = d.ventas * 12, G = d.gastos * 12, plat = pct(V, d.pctPlataforma || 0), sueldo = d.sueldo || 0;
    const ivaV = pct(V, t.iva.general), ivaG = pct(G, t.iva.general), anual = b => CF.isrTarifa(b, t.actividad.tarifa.anual).isr;
    const resico = pct(d.ventas, CF.tasaResico(d.ventas, t.resico)) * 12;
    const act = anual(Math.max(0, V - G) + sueldo) - anual(sueldo);
    const noR = [], noP = [], dudaP = [];
    if (d.socio) noR.push('Eres socio de una empresa.');
    if (plat > 0) noR.push('Vendes por plataforma: tus demás ventas no pueden ir en RESICO (regla 3.13.3 de 2026).');
    if (V > c(t.resico.tope)) noR.push('Pasas el tope anual.');
    if (!plat) noP.push('Solo si vendes por plataforma.');
    if (V > c(t.plataformas.topeDefinitivo)) noP.push('Pasas ' + pesos(c(t.plataformas.topeDefinitivo)) + ' al año.');
    if (plat < V) dudaP.push('Confirma si tus ventas directas caben aquí.');
    const l = [
      { id: 'resico', nombre: 'RESICO', isr: resico, iva: ivaV - ivaG, no: noR, duda: [], confirmado: t.resico.confirmado },
      { id: 'actividad', nombre: 'Actividad Empresarial', isr: act, iva: ivaV - ivaG, no: [], duda: [], confirmado: t.actividad.confirmado },
      { id: 'plataformas', nombre: 'Plataformas, pago final', isr: pct(V, t.plataformas.isr), iva: pct(pct(plat, t.iva.general), t.plataformas.ivaRetenido) + pct(V - plat, t.plataformas.ivaDefinitivo), no: noP, duda: dudaP, confirmado: t.plataformas.confirmado }];
    if (t.iva7) l.splice(1, 0, { id: 'resico7', nombre: 'RESICO con IVA al 7 %', isr: resico, iva: pct(V, t.iva7.tasa), no: noR, duda: [], confirmado: t.resico.confirmado && t.iva7.confirmado });
    // Lo que queda: cobrado con IVA, menos gastado con IVA, menos impuestos.
    for (const x of l) { x.total = x.isr + x.iva; x.queda = V + ivaV - G - ivaG - x.total; }
    return l;
  };

  // --- Retenciones sugeridas ---
  CF.sugerirRetencion = function (o) {
    const t = CF.tasasDe(o.anio);
    if (o.canal === 'plataforma') return { isr: pct(o.subtotal, t.plataformas.isr), iva: pct(o.iva, t.plataformas.ivaRetenido) };
    if (o.cliente !== 'empresa') return { isr: 0, iva: 0 };
    const [a, b] = t.iva.retencionServicios, isr = o.regimen === 'resico' ? t.resico.retencionEmpresa : (o.servicioProfesional ? t.actividad.retencionServicios : 0);
    return { isr: pct(o.subtotal, isr), iva: o.servicioProfesional ? Math.round(o.iva * a / b) : 0 };
  };

  // --- Calendario ---
  CF.diasExtra = function (rfc) {
    const m = /^[A-ZÑ&]{3,4}(\d{6})/.exec(String(rfc || '').toUpperCase().trim());
    if (!m) return null;
    const d = +m[1][5];
    return d === 0 ? 5 : Math.ceil(d / 2);
  };
  CF.calendario = function (anio) {
    const N = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const l = [];
    for (let m = 0; m < 12; m++) {
      const a = m === 11 ? anio + 1 : anio, k = m === 11 ? 1 : m + 2;
      l.push({ id: anio + '-' + String(m + 1).padStart(2, '0'), fecha: a + '-' + String(k).padStart(2, '0') + '-17', titulo: 'ISR e IVA de ' + N[m] + ' ' + anio, tipo: 'mensual' });
    }
    l.push({ id: 'anual-' + (anio - 1), fecha: anio + '-04-30', titulo: 'Declaración anual de ' + (anio - 1), tipo: 'anual' });
    return l.sort((x, y) => x.fecha.localeCompare(y.fecha));
  };
})(globalThis);
