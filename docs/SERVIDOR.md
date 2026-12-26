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
- `server/`: servidor, base de datos, contraseñas y Alpaca.
- `src/api/engine.ts`: reglas compartidas por el servidor y la demostración.
- `datos-servidor/invest-hero.db`: cuentas y registros. **Cópialo para respaldar. No lo compartas.**

## Falta antes de publicarlo
Alojamiento con HTTPS (`HTTPS=si`), PostgreSQL si crece, correo para recuperar contraseñas, verificación en dos pasos, respaldos automáticos y una revisión de seguridad independiente.

SQLite viene incluida en Node y aún se marca como experimental. Sirve para esta etapa; `schema.sql` es la propuesta para PostgreSQL.
