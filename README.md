# INVEST-HERO: sitio web oficial (versión 1, demostración)

## Ver el sitio en tu computadora
1. Descomprime la carpeta y ábrela en Visual Studio Code (Archivo > Abrir carpeta).
2. Abre la terminal (Terminal > Nueva terminal).
3. Escribe `npm install` y espera. Solo se hace la primera vez.
4. Escribe `npm run dev`.
5. Abre en el navegador la dirección que aparece, normalmente http://localhost:5173

Para detenerlo: Ctrl + C en la terminal. Necesitas Node 22 o más nuevo.

| Orden | Qué hace |
|---|---|
| `npm run dev` | Abre el sitio y se actualiza solo cuando guardas cambios |
| `npm test` | Comprueba las reglas de saldos, órdenes y permisos |
| `npm run build` | Crea en `dist/` la versión lista para subir a un servidor web |

## Qué es de demostración
Todo. No hay servidor, base de datos, correos ni dinero real. Los precios de criptomonedas (Binance) y divisas (Frankfurter) sí son reales; los demás son inventados. `node scripts/guardar-precios.mjs` renueva la copia que se usa sin conexión. Las cuentas viven en tu navegador: si borras sus datos, desaparecen. La contraseña no se guarda ni se comprueba, así que no uses una que ya tengas en otro sitio.

Las reglas (saldos, comisiones, permisos) se ejecutan en `src/api/demo.ts`. Ocupa el lugar del servidor, pero está dentro del navegador y **no es seguro**. Antes de tener usuarios de verdad hay que construir el backend descrito en `docs/`.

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
`.github/workflows/publicar.yml` prueba y publica la demostración en GitHub Pages con cada cambio en `main`. El servidor (`server/`) no funciona en GitHub Pages.
