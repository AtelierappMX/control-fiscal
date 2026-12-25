/* EXCEL (.xlsx) hecho aquí mismo, sin librerías. */
(function (g) {
  'use strict';
  const CF = g.CF = g.CF || {};
  const enc = new TextEncoder();
  const TABLA = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let x = 0xFFFFFFFF; for (const y of b) x = TABLA[(x ^ y) & 255] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0; };
  function zip(arch) {
    const partes = [], central = []; let pos = 0;
    const num = (...l) => { const b = new Uint8Array(l.reduce((s, x) => s + x[1], 0)), v = new DataView(b.buffer); let i = 0; for (const [n, t] of l) { t === 2 ? v.setUint16(i, n, true) : v.setUint32(i, n, true); i += t; } return b; };
    for (const [nombre, txt] of arch) {
      const n = enc.encode(nombre), d = enc.encode(txt), k = crc(d);
      const com = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x5C21, 2], [k, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
      const cab = num([0x04034b50, 4], ...com);
      partes.push(cab, n, d);
      central.push(num([0x02014b50, 4], [20, 2], ...com, [0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]), n);
      pos += cab.length + n.length + d.length;
    }
    const tam = central.reduce((s, x) => s + x.length, 0);
    const todo = [...partes, ...central, num([0x06054b50, 4], [0, 2], [0, 2], [arch.length, 2], [arch.length, 2], [tam, 4], [pos, 4], [0, 2])];
    const r = new Uint8Array(todo.reduce((s, x) => s + x.length, 0)); let i = 0;
    for (const x of todo) { r.set(x, i); i += x.length; }
    return r;
  }
  const esc = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = n => { let s = ''; for (n++; n; n = (n - 1) / 26 | 0) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  const dia = f => Math.round((Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 864e5);
  /* hojas: [{ nombre, anchos:[..], filas:[[celda]] }]
     celda: texto | {p:centavos} dinero | {f:'aaaa-mm-dd'} fecha | {t:'texto', b:true} negrita | {h:'texto'} encabezado | {p, b} total */
  CF.xlsx = function (hojas) {
    const H = hojas.map(h => {
      const filas = h.filas.map((fila, i) => '<row r="' + (i + 1) + '">' + fila.map((x, j) => {
        const r = ' r="' + col(j) + (i + 1) + '"';
        if (x == null || x === '') return '';
        if (typeof x !== 'object') x = { t: x };
        if (x.p != null) return '<c' + r + ' s="' + (x.b ? 5 : 1) + '"><v>' + x.p / 100 + '</v></c>';
        if (x.f) return '<c' + r + ' s="2"><v>' + dia(x.f) + '</v></c>';
        return '<c' + r + ' t="inlineStr" s="' + (x.h != null ? 3 : x.b ? 4 : 6) + '"><is><t xml:space="preserve">' + esc(x.h != null ? x.h : x.t) + '</t></is></c>';
      }).join('') + '</row>').join('');
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        (h.fija ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + h.fija + '" topLeftCell="A' + (h.fija + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '') +
        '<cols>' + h.anchos.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols><sheetData>' + filas + '</sheetData></worksheet>';
    });
    const ns = 'http://schemas.openxmlformats.org/', cab = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const xf = (n, f, k, w) => '<xf numFmtId="' + n + '" fontId="' + f + '" fillId="' + k + '" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top"' + (w ? ' wrapText="1"' : '') + '/></xf>';
    return zip([
      ['[Content_Types].xml', cab + '<Types xmlns="' + ns + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + H.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>'],
      ['_rels/.rels', cab + '<Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + ns + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', cab + '<workbook xmlns="' + ns + 'spreadsheetml/2006/main" xmlns:r="' + ns + 'officeDocument/2006/relationships"><sheets>' + hojas.map((h, i) => '<sheet name="' + esc(h.nombre) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', cab + '<Relationships xmlns="' + ns + 'package/2006/relationships">' + H.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + ns + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId99" Type="' + ns + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', cab + '<styleSheet xmlns="' + ns + 'spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00;[Red]\\-&quot;$&quot;#,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F4F46"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="7">' + xf(0, 0, 0) + xf(164, 0, 0) + xf(165, 0, 0) + xf(0, 2, 2, 1) + xf(0, 1, 0, 1) + xf(164, 1, 0) + xf(0, 0, 0, 1) + '</cellXfs></styleSheet>'],
      ...H.map((x, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', x])]);
  };

  // Libro para el contador: movimientos, resumen y la cuenta explicada de cada camino.
  CF.libroContador = function (movs, negocios, ym, cfg) {
    const anio = ym.slice(0, 4), nom = id => (negocios.find(n => n.id === id) || {}).nombre || '', h = l => l.map(x => ({ h: x }));
    const M = movs.filter(m => (m.fechaPago || m.fecha).slice(0, 4) === anio && CF.mesDe(m.fechaPago || m.fecha) <= ym).sort((a, b) => (a.fechaPago || a.fecha).localeCompare(b.fechaPago || b.fecha));
    const t = CF.tasasDe(+anio), si = v => v ? 'Sí' : 'No';
    const mov = [h(['Tipo', 'Negocio', 'Fecha', 'Cobrado o pagado', 'Concepto', 'Cliente o proveedor', 'Categoría', 'Canal', 'Factura', 'Sin IVA', 'IVA', 'ISR retenido', 'IVA retenido', 'Total', 'No deducible porque…', 'Folio fiscal', 'Nota'])];
    for (const m of M) mov.push([m.tipo === 'ingreso' ? 'Ingreso' : 'Gasto', nom(m.negocio), { f: m.fecha }, m.fechaPago ? { f: m.fechaPago } : 'Pendiente', m.concepto, m.quien, m.categoria, m.tipo === 'ingreso' ? (m.canal === 'plataforma' ? 'Plataforma' : 'Directo') : '', si(m.factura), { p: m.subtotal }, { p: m.iva }, { p: m.retIsr || 0 }, { p: m.retIva || 0 }, { p: m.subtotal + m.iva - (m.retIsr || 0) - (m.retIva || 0) }, m.tipo === 'gasto' ? CF.motivoNoDeducible(m, t) : '', m.uuid || m.deUuid || '', m.nota]);
    const res = [h(['Mes', 'Negocio', 'Ingresos sin IVA', 'De ellos, por plataforma', 'Gastos sin IVA', 'Gastos deducibles', 'Ganancia', 'IVA cobrado', 'IVA acreditable', 'ISR retenido', 'IVA retenido'])];
    const fila = (mes, n, l) => { const s = CF.sumas(l, t); return [mes, n, s.ingresos, s.plataforma, s.gastosTotal, s.deducibles, s.ingresos - s.gastosTotal, s.ivaCobrado, s.ivaAcreditable, s.retIsr, s.retIva]; };
    const pon = (f, b) => res.push(f.map((x, i) => i < 2 ? { t: x, b } : { p: x, b }));
    for (let i = 1; i <= +ym.slice(5); i++) {
      const k = anio + '-' + String(i).padStart(2, '0'), l = M.filter(m => CF.mesDe(m.fechaPago) === k);
      for (const n of negocios) { const x = l.filter(m => m.negocio === n.id); if (x.length) pon(fila(k, n.nombre, x)); }
      if (l.length) pon(fila(k, 'Total', l), true);
    }
    const cu = [[{ t: 'Cuenta del mes ' + ym, b: true }], [{ t: 'Estimado para revisar con un contador. No es una declaración.' }], []];
    for (const x of CF.caminos(movs, ym, cfg)) {
      cu.push([{ h: x.nombre }, { h: 'Monto' }, { h: 'Explicación' }]);
      for (const y of x.no) cu.push(['No aplica con tus datos', '', y]);
      for (const y of x.duda) cu.push(['Confirmar', '', y]);
      for (const [n, z] of [['ISR', x.isr], ['IVA', x.iva]]) {
        cu.push([{ t: n, b: true }]);
        for (const p of z.pasos) cu.push([p.texto, typeof p.valor === 'number' ? { p: p.valor } : p.valor, p.nota || '']);
        for (const f of z.fuentes) cu.push(['Fuente', f.confirmado === false ? 'Sin confirmar' : 'Confirmada', f.fuente + '. ' + f.fecha + '. Revisado: ' + f.revisado + '. ' + (f.aviso || '') + ' ' + f.url]);
      }
      cu.push([{ t: 'Total estimado por pagar', b: true }, { p: x.pagar, b: true }], []);
    }
    return CF.xlsx([
      { nombre: 'Resumen', anchos: [10, 24, 17, 17, 17, 17, 17, 17, 17, 17, 17], filas: res, fija: 1 },
      { nombre: 'Cuenta explicada', anchos: [52, 18, 90], filas: cu },
      { nombre: 'Movimientos', anchos: [10, 20, 12, 14, 34, 28, 22, 12, 9, 14, 13, 13, 13, 14, 28, 40, 30], filas: mov, fija: 1 }]);
  };
})(globalThis);
