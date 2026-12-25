import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
for (const f of ['tasas', 'calculos', 'xml', 'excel', 'datos']) await import('../js/' + f + '.js');
const CF = globalThis.CF;
const YO = 'XAXX900101AB1', OTRO = 'AAA010101AAA';
let k = 0; const uid = () => '00000000-0000-4000-8000-' + String(++k).padStart(12, '0');
const cfdi = (o = {}) => { const d = { tipo: 'I', de: YO, para: OTRO, sub: '1000.00', iva: '160.00', total: '1160.00', extra: '', met: 'PUE', uuid: uid(), forma: '03', imp: null, attr: '', ...o };
  return `<?xml version="1.0"?><cfdi:Comprobante xmlns:cfdi="x" Version="4.0" Fecha="2027-01-10T10:00:00" SubTotal="${d.sub}" Total="${d.total}" Moneda="MXN" MetodoPago="${d.met}" FormaPago="${d.forma}" TipoDeComprobante="${d.tipo}" ${d.attr}><cfdi:Emisor Rfc="${d.de}" Nombre="A &amp; B"/><cfdi:Receptor Rfc="${d.para}" Nombre="Cliente"/><cfdi:Conceptos><cfdi:Concepto Descripcion="Suscripción &lt;mes&gt;"><cfdi:Impuestos><cfdi:Traslados><cfdi:Traslado Base="${d.sub}" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="${d.iva}"/></cfdi:Traslados></cfdi:Impuestos></cfdi:Concepto></cfdi:Conceptos>${d.imp ?? `<cfdi:Impuestos><cfdi:Retenciones>${d.extra}</cfdi:Retenciones><cfdi:Traslados><cfdi:Traslado Base="${d.sub}" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="${d.iva}"/></cfdi:Traslados></cfdi:Impuestos>`}<cfdi:Complemento><tfd:TimbreFiscalDigital UUID="${d.uuid}"/></cfdi:Complemento></cfdi:Comprobante>`; };
const pago = (u, antes, pag, propio = uid()) => `<cfdi:Comprobante Version="4.0" Fecha="2027-02-05T10:00:00" SubTotal="0" Total="0" Moneda="XXX" TipoDeComprobante="P"><cfdi:Emisor Rfc="${YO}"/><cfdi:Receptor Rfc="${OTRO}"/><cfdi:Complemento><pago20:Pagos><pago20:Pago FechaPago="2027-02-04T12:00:00"><pago20:DoctoRelacionado IdDocumento="${u.toLowerCase()}" ImpSaldoAnt="${antes}" ImpPagado="${pag}"/></pago20:Pago></pago20:Pagos><tfd:TimbreFiscalDigital UUID="${propio}"/></cfdi:Complemento></cfdi:Comprobante>`;
let i = 0; const op = { rfc: YO, negocio: 'n', id: () => 'm' + ++i };
const imp = (l, ex = [], o = op) => CF.importarCfdi([].concat(l).map((texto, j) => ({ nombre: j + '.xml', texto })), ex, o);

test('XML: ingreso con retención; no suma dos veces el IVA de los conceptos', () => {
  const r = imp(cfdi({ total: '1147.50', extra: '<cfdi:Retencion Impuesto="001" Importe="12.50"/>' })); const m = r.nuevos[0];
  assert.deepEqual([m.tipo, m.subtotal, m.iva, m.gravado, m.retIsr, m.cliente, m.fechaPago, m.concepto, m.tasa], ['ingreso', 100000, 16000, 100000, 1250, 'empresa', '2027-01-10', 'Suscripción <mes>', '16']); assert.equal(r.avisos.length, 0);
});
test('XML: si me la emiten a mí es gasto; si no es mía se rechaza; el mismo folio no se repite', () => {
  const x = cfdi({ de: OTRO, para: YO }), r = imp([x, x]); assert.equal(r.nuevos.length, 1); assert.equal(r.nuevos[0].tipo, 'gasto'); assert.equal(r.repetidos.length, 1);
  assert.equal(imp(x, r.nuevos).repetidos.length, 1); assert.equal(imp(cfdi({ de: OTRO, para: OTRO })).errores.length, 1);
  assert.equal(imp(x, [], { ...op, rfc: '', sentido: 'gasto' }).nuevos[0].tipo, 'gasto');
});
test('XML a crédito: pendiente, pago parcial y pago final cuadran al centavo y no se repiten', () => {
  const u = uid(), a = imp(cfdi({ met: 'PPD', uuid: u, sub: '1000.01', total: '1160.01' })); assert.equal(a.nuevos[0].fechaPago, '');
  const p1 = pago(u, '1160.01', '386.67'), b = imp(p1, a.nuevos); assert.equal(b.nuevos.length, 1); assert.equal(b.cambiados.length, 1);
  assert.equal(b.nuevos[0].fechaPago, '2027-02-04'); assert.equal(b.nuevos[0].subtotal + b.cambiados[0].subtotal, 100001); assert.equal(b.nuevos[0].iva + b.cambiados[0].iva, 16000);
  const est = [...b.nuevos, ...b.cambiados]; assert.equal(imp(p1, est).repetidos.length, 1);
  const f = imp(pago(u, '773.34', '773.34'), est); assert.equal(f.nuevos.length, 0); assert.equal(f.cambiados[0].fechaPago, '2027-02-04');
  assert.equal(imp([p1, cfdi({ met: 'PPD', uuid: u })]).errores.length, 0); assert.equal(imp(p1).errores.length, 1);
});
test('XML: devolución en negativo, dólares y tasa 0', () => {
  assert.equal(imp(cfdi({ tipo: 'E' })).nuevos[0].subtotal, -100000);
  assert.equal(imp(cfdi({ attr: 'TipoCambio="20"' }).replace('"MXN"', '"USD"')).nuevos[0].subtotal, 2000000);
  const z = imp(cfdi({ iva: '0', total: '1000', imp: '<cfdi:Impuestos><cfdi:Traslados><cfdi:Traslado Base="1000" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.000000" Importe="0"/></cfdi:Traslados></cfdi:Impuestos>' })).nuevos[0]; assert.deepEqual([z.tasa, z.gravado], ['0', 0]);
});
test('XML malos: se explican y no detienen a los buenos', () => {
  const r = imp(['hola', cfdi().slice(0, -30), cfdi().replace(/<tfd[^>]*>/, ''), '<!DOCTYPE x [<!ENTITY a "b">]>' + cfdi(), cfdi({ tipo: 'N' }), cfdi()]); assert.equal(r.errores.length, 5); assert.equal(r.nuevos.length, 1);
});
test('Respaldo: abre con su contraseña, no con otra, y rechaza archivos ajenos o alterados', async () => {
  const d = { movimientos: imp(cfdi()).nuevos, negocios: [{ id: 'n', nombre: 'Ñandú' }], config: { id: 'config' } }, t = await CF.cifrar(d, 'clave de prueba');
  assert.ok(!t.includes('Ñandú') && !t.includes(OTRO)); assert.deepEqual(await CF.descifrar(t, 'clave de prueba'), d);
  await assert.rejects(CF.descifrar(t, 'otra clave'), /contraseña/); await assert.rejects(CF.descifrar('{}', 'x'), /no es un respaldo/); await assert.rejects(CF.cifrar(d, 'corta'), /8/);
  assert.throws(() => CF.validar({ ...d, movimientos: [{ id: 'x', tipo: 'otro' }] }));
});
test('Excel: tres hojas, montos exactos y texto que parece fórmula queda como texto', () => {
  const m = imp(cfdi()).nuevos; m[0].concepto = '=1+1<&'; const b = Buffer.from(CF.libroContador(m, [{ id: 'n', nombre: 'Uno' }], '2027-01', {})), s = b.toString('utf8');
  assert.equal(b.readUInt32LE(0), 0x04034b50); assert.ok(s.includes('<t xml:space="preserve">=1+1&lt;&amp;</t>')); assert.ok(s.includes('<v>1000</v>')); assert.ok(!s.includes('<f>')); assert.equal((s.match(/<sheet name=/g) || []).length, 3); assert.ok(s.includes('Sin confirmar'));
});
