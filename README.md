# INVEST-HERO: sitio web oficial (versión 1, demostración)

## Ver el sitio en tu computadora
1. Descomprime la carpeta y ábrela en Visual Studio Code (Archivo > Abrir carpeta).
2. Abre la terminal (Terminal > Nueva terminal).
3. Escribe `npm install` y espera. Solo se hace la primera vez.
4. Escribe `npm run dev`.
5. Abre en el navegador la dirección que aparece, normalmente http://localhost:5173

Para detenerlo: Ctrl + C en la terminal. Necesitas Node 22.13 o más nuevo.

| Orden | Qué hace |
|---|---|
| `npm run dev` | Abre el sitio y se actualiza solo cuando guardas cambios |
| `npm test` | Comprueba las reglas de saldos, órdenes y permisos |
| `npm run build` | Crea en `dist/` la versión lista para subir a un servidor web |

## Qué es real y qué es de práctica
- **Reales:** los precios de los mercados. Vienen de Binance y Frankfurter (Kraken es el respaldo del servidor), solo para mirar. Las gráficas de «Mercado completo» son de TradingView.
- **De práctica:** todo el dinero, las compras, el trading, el copy trading, la minería y las inversiones.
- **Página de demostración:** las cuentas viven en el navegador de cada persona y no son seguras. No uses una contraseña que ya tengas en otro sitio.
- **Servidor (`server/`):** guarda cuentas y contraseñas protegidas. Usa las mismas reglas, en `src/api/engine.ts`.

`node scripts/guardar-precios.mjs` renueva la copia de precios que se usa sin conexión.

## Dónde cambiar cada cosa
| Quiero cambiar | Archivo |
|---|---|
| Textos de la portada | `src/components/home/Hero.tsx` |
| Noticias | `src/news.ts` |
| Objetos, empresas, traders y ranking de ejemplo | `src/api/catalog.ts` |
| Colores, tamaños y espacios | `src/styles.css` |
| Imágenes | `public/img/` |

## Servidor
`npm run servidor` (o `INICIAR-SERVIDOR.bat` en Windows) abre la versión con cuentas reales en http://localhost:8080. Ver `docs/SERVIDOR.md`.

## Página en internet
`.github/workflows/publicar.yml` prueba y publica la demostración en GitHub Pages con cada cambio en `main`. El servidor (`server/`) no funciona en GitHub Pages: se publica gratis en Cloudflare con `wrangler.jsonc`, ver `docs/SERVIDOR.md`.
