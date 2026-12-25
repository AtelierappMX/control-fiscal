# Control fiscal

Programa para registrar ingresos y gastos y **estimar** ISR e IVA en México. Los resultados se revisan con un contador. No presenta declaraciones ni decide el régimen.

## Abrirlo
Doble clic en `index.html` (Chrome o Edge). Funciona sin internet. Úsalo siempre en el mismo navegador: ahí se guardan los datos.

## Tus datos
- Se guardan solo en ese navegador. No se envían a ningún lado; el propio programa tiene bloqueadas las conexiones.
- Haz un respaldo cada semana en Ajustes. Si borras los datos del navegador sin respaldo, se pierden.
- Esta carpeta está en el Escritorio, que se sube a OneDrive. No guardes aquí tus respaldos, Excel ni facturas reales.
- Nunca pide contraseña del SAT, CIEC ni e.firma.

## Actualizar las tasas
Todo está en `js/tasas.js`, por año, con fuente y fecha. Pendiente: la tarifa 2027 de Actividad Empresarial (Anexo 8 de la Miscelánea 2027).

## Pruebas
```
node --test pruebas/
```

## Archivos
| Archivo | Qué hace |
|---|---|
| `js/tasas.js` | Tasas y reglas por año |
| `js/calculos.js` | ISR, IVA, comparación y calendario |
| `js/xml.js` | Lee facturas CFDI 3.3 y 4.0 y comprobantes de pago |
| `js/excel.js` | Hace el Excel |
| `js/datos.js` | Guarda los datos y hace el respaldo cifrado |
| `js/ejemplo.js`, `js/aprende.js` | Mes inventado y explicaciones |
| `js/app.js`, `estilo.css` | Pantallas |
| `sw.js`, `manifest.webmanifest` | Solo se usan si algún día se publica como página |

## Lo que no calcula
Nómina, IEPS, estímulos de la frontera, deducción anual de equipo, pérdidas de años anteriores, deducciones personales, recargos ni sociedades. Con ventas exentas, el IVA de los gastos puede restarse solo en parte.

## Puntos de regreso
Las versiones quedan guardadas con Git: `git log --oneline`.
