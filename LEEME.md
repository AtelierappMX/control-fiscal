# Control fiscal

Programa para registrar ingresos y gastos y **estimar** ISR e IVA en México. Los resultados se revisan con un contador. No presenta declaraciones ni decide el régimen.

## Abrirlo
Abre la página publicada en el teléfono o la computadora, y en Ajustes elige «Instalar». También abre con doble clic en `index.html`. Funciona sin internet.

## Tus datos
- Se guardan primero en el aparato. Al entrar a tu cuenta se suben a la base cuando hay internet, y se ven igual en tus otros aparatos.
- Si editas lo mismo en dos aparatos, queda la última edición.
- Sin cuenta, los datos están solo en ese navegador. Haz respaldos en Ajustes.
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
| `js/datos.js` | Guarda los datos, lleva la cola por subir y hace el respaldo cifrado |
| `js/nube.js` | Cuenta y sincronización |
| `js/conexion.js` | Dirección y llave pública de la base (vacío = sin cuenta). La misma dirección va en `connect-src` de `index.html` |
| `sql/instalar.sql`, `sql/quitar.sql` | Crean y quitan lo de este programa en la base. `quitar.sql` borra la copia de internet |
| `js/ejemplo.js`, `js/aprende.js` | Mes inventado y explicaciones |
| `js/app.js`, `estilo.css` | Pantallas |
| `sw.js`, `manifest.webmanifest` | Instalar y abrir sin internet. Al publicar, sube el número de `CAJA` en `sw.js` |

## Lo que no calcula
Nómina, IEPS, estímulos de la frontera, deducción anual de equipo, pérdidas de años anteriores, deducciones personales, recargos ni sociedades. Con ventas exentas, el IVA de los gastos puede restarse solo en parte.

## Puntos de regreso
Las versiones quedan guardadas con Git: `git log --oneline`.
