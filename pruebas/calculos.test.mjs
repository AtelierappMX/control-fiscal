import test from 'node:test';
import assert from 'node:assert/strict';
await import('../js/tasas.js'); await import('../js/calculos.js');
const CF = globalThis.CF, { c } = CF.dinero;
let n = 0;
const mov = o => ({ id: String(++n), tipo: 'ingreso', negocio: 'a', fecha: o.f, fechaPago: o.f, factura: true, canal: 'directo', iva: 0, retIsr: 0, retIva: 0, ...o, subtotal: c(o.s), ...(o.i != null ? { iva: c(o.i) } : { iva: c(o.s * .16) }), retIsr: c(o.ri || 0), retIva: c(o.rv || 0) });
const gasto = o => mov({ tipo: 'gasto', ...o });

test('Anexo 8: la tarifa de cada mes es la de enero por el número de mes (a ±5 centavos por mes)', () => {
  const T = CF.tasas[2026].actividad.tarifa;
  for (let m = 1; m <= 12; m++) T.meses[m].forEach((r, i) => {
    assert.equal(r[2], T.meses[1][i][2]);
    if (i) assert.ok(Math.abs((r[0] - .01) - (T.meses[1][i][0] - .01) * m) < .05 * m, `mes ${m} renglón ${i}`);
    assert.ok(Math.abs(r[1] - T.meses[1][i][1] * m) < .05 * m, `cuota mes ${m} renglón ${i}`);
  });
  assert.deepEqual(T.meses[12], T.anual);
});
test('Anexo 8: cada cuota fija coincide con el impuesto acumulado de los renglones anteriores', () => {
  const T = CF.tasas[2026].actividad.tarifa;
  for (const tabla of [...Object.values(T.meses), T.anual]) for (let i = 1; i < tabla.length; i++) {
    const calc = tabla[i - 1][1] + (tabla[i][0] - tabla[i - 1][0]) * tabla[i - 1][2] / 100;
    assert.ok(Math.abs(calc - tabla[i][1]) < .15, `renglón ${i}: ${calc} contra ${tabla[i][1]}`);
  }
});
test('Actividad Empresarial: enero con ganancia de $20,000', () => {
  const r = CF.isrActividad([mov({ f: '2026-01-10', s: 30000 }), gasto({ f: '2026-01-12', s: 10000 })], '2026-01');
  assert.equal(r.pagar, 238365); // 1,856.84 + (20,000 − 17,533.65) × 21.36 %
});
test('Límites exactos de la tarifa', () => {
  const T = CF.tasas[2026].actividad.tarifa.meses[1];
  assert.equal(CF.isrTarifa(c(844.59), T).tasa, 1.92); assert.equal(CF.isrTarifa(c(844.60), T).isr, c(16.22)); assert.equal(CF.isrTarifa(0, T).isr, 0); assert.equal(CF.isrTarifa(-5, T).isr, 0);
});
// Ejemplos resueltos del material de capacitación del SAT (RESICO 2023, «Casos prácticos» 1 y 2).
test('Ejemplo del SAT: RESICO con $18,350 al mes = $183.50, y con $15,000 = $150', () => {
  const m = [mov({ f: '2026-01-10', s: 18350 }), mov({ f: '2026-02-10', s: 18350 }), mov({ f: '2026-03-10', s: 15000 })];
  assert.deepEqual(['2026-01', '2026-02', '2026-03'].map(k => CF.isrResico(m, k).pagar), [18350, 18350, 15000]);
});
test('Ejemplo del SAT: cómo se aplica una tarifa (base $4,900 = $284.73; base $8,900 = $694.34)', () => {
  const T2022 = [[0.01, 0, 1.92], [644.59, 12.38, 6.40], [5470.93, 321.26, 10.88]];
  assert.equal(CF.isrTarifa(c(4900), T2022).isr, 28473); assert.equal(CF.isrTarifa(c(8900), T2022).isr, 69434);
});
test('RESICO: orillas de la tabla del artículo 113-E', () => {
  const t = CF.tasas[2027].resico;
  for (const [v, p] of [[25000, 1], [25000.01, 1.1], [50000, 1.1], [50000.01, 1.5], [83333.33, 1.5], [83333.34, 2], [208333.33, 2], [208333.34, 2.5]]) assert.equal(CF.tasaResico(c(v), t), p, String(v));
});
test('RESICO: la retención de 1.25 % se resta y nunca queda negativo', () => {
  const r = CF.isrResico([mov({ f: '2027-01-10', s: 20000, ri: 250 })], '2027-01');
  assert.equal(r.causado, 20000); assert.equal(r.pagar, 0); assert.equal(r.sobra, 5000);
});
test('Actividad Empresarial acumula y descuenta pagos anteriores', () => {
  const m = [mov({ f: '2026-01-10', s: 20000 }), mov({ f: '2026-02-10', s: 20000 })];
  const a = CF.isrActividad(m, '2026-01'), b = CF.isrActividad(m, '2026-02');
  assert.equal(b.acumulado, CF.isrTarifa(c(40000), CF.tasas[2026].actividad.tarifa.meses[2]).isr);
  assert.equal(a.pagar + b.pagar, b.acumulado);
});
test('Una pérdida del segundo mes no devuelve ni cobra ISR', () => {
  const m = [mov({ f: '2026-01-10', s: 20000 }), gasto({ f: '2026-02-10', s: 30000 })];
  assert.equal(CF.isrActividad(m, '2026-02').pagar, 0);
});
test('No cuenta lo que no se ha cobrado ni pagado', () => {
  const m = [mov({ f: '2026-01-10', s: 1000 }), mov({ f: '2026-01-10', s: 9000, fechaPago: '' }), gasto({ f: '2026-01-05', s: 500, fechaPago: '2026-02-01' })];
  const s = CF.isrActividad(m, '2026-01'); assert.equal(s.base, c(1000)); assert.equal(CF.ivaNormal(m, '2026-01').pagar, 16000);
});
test('Gastos que no bajan impuestos: sin factura, personales, efectivo de más de $2,000 y equipo', () => {
  const b = { f: '2026-01-05' }, m = [mov({ ...b, s: 50000 }), gasto({ ...b, s: 100, factura: false }), gasto({ ...b, s: 200, personal: true }), gasto({ ...b, s: 1800, efectivo: true }), gasto({ ...b, s: 1000, efectivo: true }), gasto({ ...b, s: 7000, categoria: 'Equipo e inversión' })];
  const s = CF.sumas(m, CF.tasasDe(2026));
  assert.equal(s.deducibles, c(1000)); assert.equal(s.descartados.length, 3); assert.equal(s.inversion, c(7000)); assert.equal(s.ivaAcreditable, c(1280));
});
test('IVA: el saldo a favor pasa al mes siguiente, aun con un mes vacío en medio y cambio de año', () => {
  const m = [gasto({ f: '2026-11-05', s: 1000 }), mov({ f: '2027-01-05', s: 3000 })];
  assert.equal(CF.ivaNormal(m, '2026-11').favor, 16000); assert.equal(CF.ivaNormal(m, '2026-12').favor, 16000);
  const r = CF.ivaNormal(m, '2027-01'); assert.equal(r.pagar, 32000); assert.equal(r.favor, 0);
});
test('IVA al 7 %: solo desde 2027, sin restar gastos y restando retención', () => {
  const m = [mov({ f: '2027-01-05', s: 30000, rv: 100 }), gasto({ f: '2027-01-05', s: 10000 }), mov({ f: '2027-01-06', s: 5000, i: 0 })];
  assert.equal(CF.iva7(m, '2027-01').pagar, c(2000)); assert.equal(CF.iva7(m, '2026-12'), null);
});
test('IVA al 7 %: empata con el normal cuando el gasto es 56.25 % de la venta', () => {
  const m = [mov({ f: '2027-01-05', s: 10000 }), gasto({ f: '2027-01-05', s: 5625 })];
  assert.equal(CF.iva7(m, '2027-01').pagar, CF.ivaNormal(m, '2027-01').pagar);
});
test('Mercado Libre: retención sugerida 2.5 % de ISR y la mitad del IVA', () => {
  assert.deepEqual(CF.sugerirRetencion({ anio: 2026, canal: 'plataforma', subtotal: c(1000), iva: c(160) }), { isr: 2500, iva: 8000 });
});
test('Empresa: RESICO 1.25 %; servicio profesional 10 % y dos terceras partes del IVA', () => {
  const o = { anio: 2027, canal: 'directo', cliente: 'empresa', subtotal: c(1000), iva: c(160) };
  assert.deepEqual(CF.sugerirRetencion({ ...o, regimen: 'resico' }), { isr: 1250, iva: 0 });
  assert.deepEqual(CF.sugerirRetencion({ ...o, regimen: 'actividad', servicioProfesional: true }), { isr: 10000, iva: 10667 });
});
test('Caminos: vender por plataforma cierra RESICO; vender solo directo cierra plataformas', () => {
  const p = CF.caminos([mov({ f: '2027-01-05', s: 1000, canal: 'plataforma' })], '2027-01'), d = CF.caminos([mov({ f: '2027-01-05', s: 1000 })], '2027-01');
  const q = (l, id) => l.find(x => x.id === id);
  assert.ok(q(p, 'resico').no.length); assert.equal(q(p, 'plataformas').no.length, 0); assert.equal(q(d, 'resico').no.length, 0); assert.ok(q(d, 'plataformas').no.length); assert.ok(q(p, 'actividad').no.length === 0);
  assert.ok(q(CF.caminos([], '2027-01', { socio: true }), 'resico').no.length);
  assert.ok(!CF.caminos([], '2026-12').some(x => x.id === 'resico7'));
});
test('Plataformas, pago final: 2.5 % de todo; IVA 8 % en lo directo', () => {
  const m = [mov({ f: '2027-01-05', s: 1000, canal: 'plataforma', ri: 25, rv: 80 }), mov({ f: '2027-01-06', s: 500 })];
  assert.equal(CF.isrPlataformas(m, '2027-01').pagar, c(12.5)); assert.equal(CF.ivaPlataformas(m, '2027-01').pagar, c(40)); assert.equal(CF.ivaPlataformas(m, '2027-01').causado, c(120));
});
test('2027: la tarifa de Actividad Empresarial sale «sin confirmar»; un año sin tasas también', () => {
  assert.equal(CF.caminos([], '2027-03').find(x => x.id === 'actividad').confirmado, false);
  assert.equal(CF.tasasDe(2031).resico.confirmado, false); assert.equal(CF.tasas[2027].resico.confirmado, true);
});
test('Simulador: el sueldo sube el ISR de Actividad Empresarial y no el de RESICO', () => {
  const b = { anio: 2027, ventas: c(30000), gastos: c(10000), pctPlataforma: 0 }, q = (d, id) => CF.simular(d).find(x => x.id === id).isr;
  assert.ok(q({ ...b, sueldo: c(200000) }, 'actividad') > q(b, 'actividad')); assert.equal(q({ ...b, sueldo: c(200000) }, 'resico'), q(b, 'resico')); assert.equal(q(b, 'resico'), c(3960));
});
test('Calendario: diciembre se paga el 17 de enero; días extra según el RFC', () => {
  const k = CF.calendario(2027); assert.equal(k.length, 13); assert.equal(k.find(x => x.id === '2027-12').fecha, '2028-01-17');
  assert.deepEqual([1, 2, 3, 6, 9, 0].map(d => CF.diasExtra('XAXX90010' + d + 'AB1')), [1, 1, 2, 3, 5, 5]); assert.equal(CF.diasExtra(''), null);
});
