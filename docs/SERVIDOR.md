# Servidor de INVEST-HERO

Funciona en tu computador, sin costo. **No mueve dinero real.**

## Encenderlo en Windows
1. Instala Node 22.13 o más nuevo. Para ver tu versión: `node -v`.
2. Doble clic en `INICIAR-SERVIDOR.bat`. También sirve `npm install` y luego `npm run servidor`.
3. Abre http://localhost:8080 y crea tu cuenta.
4. Para ser administrador: `npm run admin -- tu@correo.com`. Recarga la página.

## Conectar la cuenta de práctica de Alpaca
1. Crea una cuenta de práctica (paper) en alpaca.markets y genera sus claves.
2. Copia `secretos.env.ejemplo` con el nombre `secretos.env` y pega ahí las claves.
3. Reinicia el servidor. Entra a Administración, Bróker.

La dirección de práctica está fija en `server/alpaca.ts`: ese código no puede operar con dinero real. **Se probó contra un Alpaca simulado, todavía no contra el de verdad.**

## Qué protege
| Riesgo | Protección |
|---|---|
| Robo de contraseñas | Se guarda una huella con scrypt, nunca la contraseña |
| Robo de sesión | Cookie que JavaScript no puede leer; en la base solo está su huella |
| Órdenes desde otro sitio | Revisión de origen y llave CSRF |
| Doble clic | La misma petición no se ejecuta dos veces |
| Saldos alterados | El navegador solo pide; el servidor calcula. Si el libro no cuadra, no se guarda |
| Borrar historial | La base rechaza cambiar o borrar asientos y auditoría |
| Adivinar contraseñas | Máximo 10 intentos cada 15 minutos |

## Archivos
- `server/core.ts` y `server/base.ts`: API y base de datos, iguales en todos los servidores.
- `server/app.ts`, `db.ts`, `index.ts`: para Node. `server/nube.ts`: para Cloudflare.
- `server/auth.ts` y `alpaca.ts`: contraseñas y bróker de práctica.
- `src/api/engine.ts`: reglas compartidas por el servidor y la demostración.
- `datos-servidor/invest-hero.db`: cuentas y registros. **Cópialo para respaldar. No lo compartas.**

## Entre usuarios reales (dinero de práctica)
- **Copy trading:** solo se copia a quien lo permite. Se copian las operaciones nuevas, en proporción al capital, y se cierran cuando el trader cierra. Se revisa al operar y cada 5 segundos, así que el precio de quien copia puede ser algo distinto.
- **Parte del trader:** cada trader elige de 0 a 50% (`fee`). Quien copia lo acepta al empezar y no cambia después. Se cobra solo de ganancias nuevas ya cerradas: si la copia pierde, primero se recupera. Sale de quien copia y entra al trader en la misma transacción, por la cuenta `copy:pago-a-traders`, que entre todas las cuentas suma cero.
- **Mi bróker:** ventana para elegir bróker. Solo funciona la cuenta de práctica; las demás se muestran con los campos cerrados, sin pedir ni enviar claves.
- **Mercado entre jugadores:** el objeto y los VELKARYS cambian de dueño en la misma operación; comisión del 5%.
- **Ranking:** los 5 jugadores con más VELKARYS.

## Ponerlo en internet gratis con Cloudflare (recomendado)
**Publicado el 26-12-2026:** https://invest-hero.yustizsebastian090.workers.dev. Se actualiza solo con cada cambio en `main`, si pasan las pruebas. Comprobado ahí con cuentas reales y dinero de práctica: registro, administración, operar Bitcoin y euro/dólar, y copy trading.

**Precios en Cloudflare:** Binance rechaza a sus servidores (error 403, visto el 26-12-2026). Para criptomonedas y oro el servidor usa Kraken, pasado de dólares a USDT. Para acciones y ETF usa las versiones digitales de Kraken (xStocks), solo si compra y venta están a menos de 1%. El 26-12-2026 pasaban once: AAPL, AMD, AMZN, COIN, GOOGL, INTC, META, NVDA, TSLA, SPY y QQQ. Las demás se ven, pero ahí no se pueden operar; si una deja de tener precio confiable, tampoco se puede vender hasta que vuelva.

**Los precios de Alpaca no se usan para los jugadores:** su contrato de datos prohíbe pasarlos a otras personas sin permiso (alpaca.markets/support/redistribute-alpaca-api). Alpaca queda solo para el panel del administrador. Los fallos quedan en Observability del panel de Cloudflare.

**Gráfica con tus operaciones:** en Trading, `src/components/TradeChart.tsx` usa Lightweight Charts, el motor libre de TradingView (licencia Apache 2.0, exige mostrar su nombre y enlace). Dibuja entradas, cierres, límites, objetivo y resultado en vivo; el cálculo está en `src/components/marks.ts`. No envía las operaciones a TradingView. Las velas son de Binance y el servidor abre con Kraken, así que la entrada puede quedar un poco separada de la vela.

**Compra y venta al estilo MetaTrader 5:** `src/components/OneClick.tsx` es el panel de un clic (venta, lotes, compra) y `src/api/lots.ts` convierte lotes en monto. 1 lote: 100.000 unidades en divisas, 100 onzas de oro, platino o paladio, 5.000 de plata, 1 acción, 1 BTC o ETH; en las demás criptomonedas depende de su precio. SL y TP se escriben en precio y el servidor los guarda como % del margen. El SL y TP de una operación abierta se cambian con `POST /sim/positions/:id/stops` (`sl` y `tp` en precio; sin valor, se quitan); el SL puede quedar en la entrada o en ganancia. El servidor no cambió: sigue recibiendo el monto y decide el precio. Hay un solo precio y comisión, sin spread.

**Gráficas de TradingView completas:** en «Mercado completo» y como opción en Trading. Son solo para mirar y van en un marco aislado (`src/components/TradingView.tsx`), así su código no ve la sesión. `server/cabeceras.json` permite solo esa dirección. TradingView recibe datos básicos del visitante, como su dirección de internet, y su nombre debe quedar visible. OANDA quedó descartada: a Chile le toca su filial OANDA Global Markets, que no permite usar la API.

La configuración está en `wrangler.jsonc`. Es el mismo servidor, con su propia base de datos.
1. Crea una cuenta gratis en dash.cloudflare.com. No elijas ningún plan de pago.
2. Workers & Pages, Create application, GitHub. Da acceso solo al repositorio `invest-hero` y elígelo.
3. No cambies nada y toca Save and Deploy. La dirección termina en `.workers.dev`.
4. **Crea primero tu cuenta** en la página nueva. Después, en Settings, Variables and Secrets, agrega `ADMIN_EMAIL` con tu correo: serás administrador. En ese orden, porque aún no se confirma el correo.
5. Alpaca: en el mismo lugar agrega `ALPACA_KEY_ID` y `ALPACA_SECRET_KEY` como Secret.

Límites del plan gratis, leídos el 26-12-2026: 100.000 peticiones y 100.000 filas escritas al día, 5 GB de datos. Si se pasan, falla hasta el día siguiente (00:00 UTC). Con gente conectada las operaciones se revisan cada 10 segundos; sin nadie, cada minuto.

Antes de publicar, Cloudflare corre las pruebas; cada una tiene hasta 30 segundos, porque una máquina lenta puede tardar.

Para probarlo en tu computador: `npm run nube:probar`. **No borres el Worker ni la sección `migrations`: ahí viven las cuentas.** La copia diaria en `respaldos/` es solo de la versión Node.

## Otra opción: Render (de pago)
`render.yaml` trae la configuración. Precio leído en render.com el 26-12-2026: US$ 7 al mes por el servidor más US$ 0,25 por 1 GB de disco. El plan gratis no sirve: borra las cuentas en cada reinicio.
1. Entra a render.com con tu cuenta de GitHub y da acceso solo al repositorio `invest-hero`.
2. New, Blueprint, elige `invest-hero` y confirma.
3. Crea tu cuenta en la página nueva. En Render abre Shell y escribe `npm run admin -- tu@correo.com`.
4. Alpaca: en Environment agrega `ALPACA_KEY_ID` y `ALPACA_SECRET_KEY` de la cuenta de práctica.
5. Comprobar tras publicar: que `X-Forwarded-For` entregue la dirección de cada visitante. Si no, todos comparten el límite de intentos.

En Node hay un respaldo diario en `respaldos/`, dentro de la carpeta de datos; se guardan 7. Protege de errores, no de perder el disco.

## Falta antes de abrirlo a mucha gente
PostgreSQL si crece, correo para confirmar cuentas y recuperar contraseñas, verificación en dos pasos, respaldos fuera del servidor y una revisión de seguridad independiente.

SQLite viene incluida en Node y aún se marca como experimental. Sirve para esta etapa; `schema.sql` es la propuesta para PostgreSQL.
