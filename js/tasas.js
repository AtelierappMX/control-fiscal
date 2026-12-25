/*
  TASAS Y REGLAS POR AÑO. Este es el ÚNICO archivo que se cambia cuando el SAT publica algo nuevo.

  Cómo actualizar:
  1. Busca el año. Cambia el número y también "fuente", "fecha" y "revisado".
  2. "confirmado: false" hace que el programa muestre «Sin confirmar» junto al resultado.
  3. Corre las pruebas (ver LEEME.md).

  Los límites y cuotas están en pesos. Los porcentajes, tal como los publica la ley (1.1 = 1.1 %).
*/
(function (g) {
  'use strict';
  const CF = g.CF = g.CF || {};

  const LISR = 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf';
  const LIVA = 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LIVA.pdf';
  const RLIVA = 'https://www.diputados.gob.mx/LeyesBiblio/regley/Reg_LIVA_250914.pdf';
  const RMF26 = 'https://www.sat.gob.mx/minisitio/NormatividadRMFyRGCE/documentos2026/rmf/rmf/RMF_2026-DOF-28122025.pdf';
  const ANEXO8 = 'https://www.sat.gob.mx/minisitio/NormatividadRMFyRGCE/documentos2026/rmf/anexos/Anexo-8-RMF-2026_DOF-28122025.pdf';
  const LIF26 = 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LIF_2026.pdf';
  const LIF27 = 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LIF_2027.pdf';
  const REVISADO = '2026-12-25';

  // Cada renglón: [límite inferior, cuota fija, % sobre el excedente]
  const TARIFA_2026 = {
    fuente: 'Anexo 8 de la Resolución Miscelánea Fiscal 2026', url: ANEXO8, fecha: 'DOF 28-dic-2025', revisado: REVISADO,
    // Tarifa acumulada de cada mes (enero = 1 ... diciembre = 12), apartado B, fracción VI
    meses: {
      1: [
        [0.01, 0, 1.92],
        [844.6, 16.22, 6.4],
        [7168.52, 420.95, 10.88],
        [12598.03, 1011.68, 16],
        [14644.65, 1339.14, 17.92],
        [17533.65, 1856.84, 21.36],
        [35362.84, 5665.16, 23.52],
        [55736.69, 10457.09, 30],
        [106410.51, 25659.23, 32],
        [141880.67, 37009.69, 34],
        [425642, 133488.54, 35]
      ],
      2: [
        [0.01, 0, 1.92],
        [1689.19, 32.44, 6.4],
        [14337.03, 841.9, 10.88],
        [25196.05, 2023.36, 16],
        [29289.29, 2678.28, 17.92],
        [35067.29, 3713.68, 21.36],
        [70725.67, 11330.32, 23.52],
        [111473.37, 20914.18, 30],
        [212821.01, 51318.46, 32],
        [283761.33, 74019.38, 34],
        [851283.99, 266977.08, 35]
      ],
      3: [
        [0.01, 0, 1.92],
        [2533.78, 48.66, 6.4],
        [21505.54, 1262.85, 10.88],
        [37794.07, 3035.04, 16],
        [43933.93, 4017.42, 17.92],
        [52600.93, 5570.52, 21.36],
        [106088.5, 16995.48, 23.52],
        [167210.05, 31371.27, 30],
        [319231.51, 76977.69, 32],
        [425641.99, 111029.07, 34],
        [1276925.98, 400465.62, 35]
      ],
      4: [
        [0.01, 0, 1.92],
        [3378.37, 64.88, 6.4],
        [28674.05, 1683.8, 10.88],
        [50392.09, 4046.72, 16],
        [58578.57, 5356.56, 17.92],
        [70134.57, 7427.36, 21.36],
        [141451.33, 22660.64, 23.52],
        [222946.73, 41828.36, 30],
        [425642.01, 102636.92, 32],
        [567522.65, 148038.76, 34],
        [1702567.97, 533954.16, 35]
      ],
      5: [
        [0.01, 0, 1.92],
        [4222.96, 81.1, 6.4],
        [35842.56, 2104.75, 10.88],
        [62990.11, 5058.4, 16],
        [73223.21, 6695.7, 17.92],
        [87668.21, 9284.2, 21.36],
        [176814.16, 28325.8, 23.52],
        [278683.41, 52285.45, 30],
        [532052.51, 128296.15, 32],
        [709403.31, 185048.45, 34],
        [2128209.96, 667442.7, 35]
      ],
      6: [
        [0.01, 0, 1.92],
        [5067.55, 97.32, 6.4],
        [43011.07, 2525.7, 10.88],
        [75588.13, 6070.08, 16],
        [87867.85, 8034.84, 17.92],
        [105201.85, 11141.04, 21.36],
        [212176.99, 33990.96, 23.52],
        [334420.09, 62742.54, 30],
        [638463.01, 153955.38, 32],
        [851283.97, 222058.14, 34],
        [2553851.95, 800931.24, 35]
      ],
      7: [
        [0.01, 0, 1.92],
        [5912.14, 113.54, 6.4],
        [50179.58, 2946.65, 10.88],
        [88186.15, 7081.76, 16],
        [102512.49, 9373.98, 17.92],
        [122735.49, 12997.88, 21.36],
        [247539.82, 39656.12, 23.52],
        [390156.77, 73199.63, 30],
        [744873.51, 179614.61, 32],
        [993164.63, 259067.83, 34],
        [2979493.94, 934419.78, 35]
      ],
      8: [
        [0.01, 0, 1.92],
        [6756.73, 129.76, 6.4],
        [57348.09, 3367.6, 10.88],
        [100784.17, 8093.44, 16],
        [117157.13, 10713.12, 17.92],
        [140269.13, 14854.72, 21.36],
        [282902.65, 45321.28, 23.52],
        [445893.45, 83656.72, 30],
        [851284.01, 205273.84, 32],
        [1135045.29, 296077.52, 34],
        [3405135.93, 1067908.32, 35]
      ],
      9: [
        [0.01, 0, 1.92],
        [7601.32, 145.98, 6.4],
        [64516.6, 3788.55, 10.88],
        [113382.19, 9105.12, 16],
        [131801.77, 12052.26, 17.92],
        [157802.77, 16711.56, 21.36],
        [318265.48, 50986.44, 23.52],
        [501630.13, 94113.81, 30],
        [957694.51, 230933.07, 32],
        [1276925.95, 333087.21, 34],
        [3830777.92, 1201396.86, 35]
      ],
      10: [
        [0.01, 0, 1.92],
        [8445.91, 162.2, 6.4],
        [71685.11, 4209.5, 10.88],
        [125980.21, 10116.8, 16],
        [146446.41, 13391.4, 17.92],
        [175336.41, 18568.4, 21.36],
        [353628.31, 56651.6, 23.52],
        [557366.81, 104570.9, 30],
        [1064105.01, 256592.3, 32],
        [1418806.61, 370096.9, 34],
        [4256419.91, 1334885.4, 35]
      ],
      11: [
        [0.01, 0, 1.92],
        [9290.5, 178.42, 6.4],
        [78853.62, 4630.45, 10.88],
        [138578.23, 11128.48, 16],
        [161091.05, 14730.54, 17.92],
        [192870.05, 20425.24, 21.36],
        [388991.14, 62316.76, 23.52],
        [613103.49, 115027.99, 30],
        [1170515.51, 282251.53, 32],
        [1560687.27, 407106.59, 34],
        [4682061.9, 1468373.94, 35]
      ],
      12: [
        [0.01, 0, 1.92],
        [10135.12, 194.59, 6.4],
        [86022.12, 5051.37, 10.88],
        [151176.2, 12140.13, 16],
        [175735.67, 16069.64, 17.92],
        [210403.7, 22282.14, 21.36],
        [424353.98, 67981.92, 23.52],
        [668840.15, 125485.07, 30],
        [1276925.99, 307910.81, 32],
        [1702567.98, 444116.23, 34],
        [5107703.93, 1601862.46, 35]
      ]
    },
    // Tarifa anual del ejercicio 2026, apartado C, fracción II
    anual: [
      [0.01, 0, 1.92],
      [10135.12, 194.59, 6.4],
      [86022.12, 5051.37, 10.88],
      [151176.2, 12140.13, 16],
      [175735.67, 16069.64, 17.92],
      [210403.7, 22282.14, 21.36],
      [424353.98, 67981.92, 23.52],
      [668840.15, 125485.07, 30],
      [1276925.99, 307910.81, 32],
      [1702567.98, 444116.23, 34],
      [5107703.93, 1601862.46, 35]
    ]
  };

  // Cada renglón: [hasta este ingreso mensual, % sobre TODO el ingreso]
  const RESICO_TRAMOS = [[25000, 1], [50000, 1.1], [83333.33, 1.5], [208333.33, 2]];

  const iva = {
    general: 16, retencionServicios: [2, 3], retencionFlete: 4,
    fuente: 'Ley del IVA, arts. 1, 1-A, 1-B, 5 y 5-D', url: LIVA, fecha: 'Última reforma DOF 12-nov-2021',
    fuenteRetencion: 'Reglamento de la Ley del IVA, art. 3', urlRetencion: RLIVA, revisado: REVISADO, confirmado: true
  };
  const plataformas = (lif, url, fecha) => ({
    isr: 2.5, ivaRetenido: 50, ivaDefinitivo: 8, topeDefinitivo: 300000,
    fuente: lif + ', art. 25 fr. VI; Ley del ISR, arts. 113-A y 113-B; Ley del IVA, arts. 18-J a 18-M', url, fecha, revisado: REVISADO, confirmado: true
  });

  CF.tasas = {
    2026: {
      resico: {
        tope: 3500000, tramos: [...RESICO_TRAMOS, [3500000, 2.5]], retencionEmpresa: 1.25,
        fuente: 'Tope: regla 3.13.4 de la Miscelánea 2026. Tabla: material de capacitación del SAT (2023), sin cambios hasta la reforma del 13-nov-2026', url: 'https://bancampeche.gob.mx/wp-content/uploads/2023/02/RESICO%202023-EN%20L%C3%8DNEA.pdf', fecha: 'DOF 28-dic-2025 (tope)', revisado: REVISADO, confirmado: true
      },
      actividad: { tarifa: TARIFA_2026, retencionServicios: 10, efectivoMaximo: 2000,
        fuente: 'Ley del ISR, arts. 103 a 106 y 152', url: LISR, fecha: 'Última reforma DOF 13-nov-2026', revisado: REVISADO, confirmado: true },
      iva: { ...iva }, iva7: null,
      plataformas: plataformas('Ley de Ingresos 2026', LIF26, 'DOF 7-nov-2025')
    },
    2027: {
      resico: {
        tope: 5000000, tramos: [...RESICO_TRAMOS, [5000000, 2.5]], retencionEmpresa: 1.25,
        fuente: 'Ley del ISR, arts. 113-E y 113-J', url: LISR, fecha: 'DOF 13-nov-2026', revisado: REVISADO, confirmado: true
      },
      actividad: { tarifa: TARIFA_2026, retencionServicios: 10, efectivoMaximo: 2000,
        fuente: 'Ley del ISR, arts. 103 a 106 y 152', url: LISR, fecha: 'Última reforma DOF 13-nov-2026', revisado: REVISADO,
        confirmado: false, aviso: 'El SAT no había publicado la tarifa de 2027 al 25-dic-2026. Mientras tanto se usa la de 2026 como referencia.' },
      iva: { ...iva },
      iva7: { tasa: 7, fuente: 'Ley de Ingresos 2027, art. 25 fr. XVIII', url: LIF27, fecha: 'DOF 13-nov-2026', revisado: REVISADO, confirmado: true },
      plataformas: plataformas('Ley de Ingresos 2027', LIF27, 'DOF 13-nov-2026')
    }
  };

  CF.reglas = { RMF26, LISR, LIVA,
    decretoDias: 'https://sidof.segob.gob.mx/notas/docFuente/5328028' };

  // Si se pide un año que no está, se usa el más reciente y se marca «sin confirmar».
  CF.tasasDe = function (anio) {
    if (CF.tasas[anio]) return CF.tasas[anio];
    const hay = Object.keys(CF.tasas).map(Number).sort((a, b) => a - b);
    const base = anio < hay[0] ? hay[0] : hay[hay.length - 1];
    const copia = JSON.parse(JSON.stringify(CF.tasas[base]));
    for (const k of Object.keys(copia)) if (copia[k]) {
      copia[k].confirmado = false;
      copia[k].aviso = 'No hay tasas de ' + anio + ' en el programa; se usan las de ' + base + ' como referencia.';
    }
    return copia;
  };
})(globalThis);
