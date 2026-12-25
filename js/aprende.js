/* APRENDE: explicaciones cortas. [título, texto, fuente, dirección] */
(function (g) {
  'use strict';
  const CF = g.CF = g.CF || {}, R = CF.reglas;
  const ML = 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf', LIF = 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LIF_2027.pdf';
  CF.aprende = [
    ['ISR e IVA no son lo mismo', 'El ISR es sobre lo que ganas o cobras: sale de tu bolsa. El IVA lo paga tu cliente; tú lo guardas y lo entregas. Por eso conviene apartarlo desde que te pagan.', 'Ley del ISR y Ley del IVA', R.LIVA],
    ['Cuenta cuando te pagan', 'Un ingreso cuenta en el mes en que lo cobras, no cuando haces la factura. Un gasto cuenta cuando lo pagas.', 'Ley del ISR, arts. 102 y 105; Ley del IVA, art. 1-B', R.LISR],
    ['RESICO', 'Pagas de 1 % a 2.5 % de todo lo que cobras. No restas gastos. En 2027 el tope sube a $5 millones al año. Una vez que entras, no puedes cambiar en ese mismo año.', 'Ley del ISR, art. 113-E; regla 3.13.2', R.LISR],
    ['Actividad Empresarial', 'Pagas sobre tu ganancia: lo cobrado menos los gastos con factura. El porcentaje sube por escalones, de 1.92 % a 35 %, y se junta con tu sueldo en la declaración anual.', 'Ley del ISR, arts. 100 a 109 y 152', R.LISR],
    ['Vender por Mercado Libre', 'La plataforma te descuenta 2.5 % de ISR y la mitad del IVA, y lo entrega al SAT por ti. Si no le das tu RFC, te descuenta mucho más. Ese dinero no se pierde: se resta de lo que debes.', 'Ley del ISR, art. 113-A; Ley de Ingresos 2027, art. 25 fr. VI; Ley del IVA, art. 18-J', LIF],
    ['Mercado Libre y RESICO chocan', 'Según la regla 3.13.3 de 2026, si vendes por una plataforma y además tienes otros ingresos del negocio, esos otros no pueden ir en RESICO. Falta ver la regla de 2027. Pregúntalo antes de darte de alta.', 'Miscelánea Fiscal 2026, regla 3.13.3', R.RMF26],
    ['Tu página web y tus redes', 'Si el cliente te paga directo por transferencia o por un cobro propio, normalmente no es venta por plataforma. Si la red social cobra por ti y te deposita, puede serlo. Confírmalo con el contador.', 'Ley del ISR, art. 113-A', ML],
    ['Pago final en plataformas', 'Si solo vendes por plataforma y no pasas de $300,000 al año, puedes dejar lo que te descontaron como pago final. A cambio, no restas gastos y no puedes cambiar durante cinco años.', 'Ley del ISR, arts. 113-A y 113-B; Ley del IVA, arts. 18-L y 18-M', ML],
    ['IVA al 7 % en 2027', 'En RESICO podrás entregar 7 % de lo cobrado sin restar el IVA de tus gastos. Conviene cuando gastas poco: menos de unos 56 pesos con factura por cada 100 vendidos. Avisas al SAT dentro de los 30 días después de tu primer cobro del año y no puedes cambiar hasta el siguiente.', 'Ley de Ingresos 2027, art. 25 fr. XVIII', LIF],
    ['Qué gastos sirven', 'Deben ser necesarios para el negocio, tener factura a tu nombre y estar pagados. Si pasan de $2,000, no pueden ser en efectivo. El equipo se resta poco a poco cada año.', 'Ley del ISR, arts. 27, 103, 104 y 105', ML],
    ['Aunque no ganes, se declara', 'Si estás dado de alta con un negocio, normalmente presentas cada mes aunque salga en ceros. En RESICO, faltar tres o más meses en el año te saca del régimen.', 'Ley del ISR, arts. 106, 113-E y 113-I', ML]
  ];
  CF.pendientes = [
    'La Miscelánea Fiscal 2027 y su tarifa de Actividad Empresarial. Al 25-dic-2026 no estaban en la página del SAT.',
    'Si la regla que separa Mercado Libre de RESICO cambia en 2027.',
    'Si tu sueldo cuenta para el tope de RESICO: la ley se presta a dudas.',
    'La fecha límite para entrar a RESICO en 2027.',
    'Si los días extra según el RFC aplican a tu caso.',
    'Si te corresponde algún estímulo por estar en la frontera. Este programa no lo calcula.'];
})(globalThis);
