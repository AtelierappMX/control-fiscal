/* MES DE EJEMPLO: datos inventados. Vive en su propia base; nunca se mezcla con los datos reales. */
(function (g) {
  'use strict';
  const CF = g.CF = g.CF || {};
  CF.ejemplo = function () {
    const c = CF.dinero.c, A = 'ej-suscripciones', B = 'ej-equipos', l = [];
    const mete = (tipo, negocio, dia, concepto, quien, sub, o) => {
      const subtotal = c(sub), iva = Math.round(subtotal * .16), f = '2027-01-' + dia;
      const m = { id: 'ej-' + (l.length + 1), tipo, negocio, fecha: f, fechaPago: f, concepto, quien, subtotal, iva, gravado: subtotal, tasa: '16', categoria: tipo === 'ingreso' ? 'Ventas' : 'Otros gastos', canal: 'directo', cliente: 'particular', factura: true, efectivo: false, personal: false, retIsr: 0, retIva: 0, nota: '', uuid: '', ...o };
      if (m.canal === 'plataforma') { const r = CF.sugerirRetencion({ anio: 2027, canal: 'plataforma', subtotal, iva }); m.retIsr = r.isr; m.retIva = r.iva; }
      l.push(m);
    };
    mete('ingreso', A, '04', 'Suscripciones de enero (12 talleres)', 'Clientes de la web', 4644.83);
    mete('ingreso', A, '09', 'Plan anual', 'Taller La Aguja', 1293.10);
    mete('ingreso', B, '11', 'Paquete punto de venta', 'Ventas en Mercado Libre', 14000, { canal: 'plataforma' });
    mete('ingreso', B, '18', 'Paquete punto de venta', 'Venta por redes', 5200);
    mete('ingreso', A, '25', 'Instalación y capacitación', 'Costuras del Norte SA', 3500, { cliente: 'empresa', fechaPago: '' });
    mete('gasto', B, '06', 'Impresoras y lectores para revender', 'Proveedor de equipo', 9800, { categoria: 'Mercancía para vender' });
    mete('gasto', B, '12', 'Comisión y envíos', 'Mercado Libre', 2150, { categoria: 'Comisiones y envíos' });
    mete('gasto', A, '15', 'Servidor y dominio', 'Servicio en la nube', 640, { categoria: 'Internet y programas', factura: false });
    mete('gasto', A, '20', 'Anuncios en redes', 'Publicidad digital', 900, { categoria: 'Publicidad' });
    mete('gasto', B, '22', 'Material de empaque', 'Papelería El Centro', 2300, { categoria: 'Mercancía para vender', efectivo: true });
    return { movimientos: l, negocios: [{ id: A, nombre: 'Suscripciones (ejemplo)' }, { id: B, nombre: 'Punto de venta (ejemplo)' }], config: { id: 'config', usaPlataformas: true, regimen: '', sueldo: 0 } };
  };
})(globalThis);
