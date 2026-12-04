# Repositorios de infrastructure
Aquí es donde se encuentran las implementaciones concretas de los contratos definidos en el dominio, como repositorios, servicios externos, y cualquier otra dependencia que la aplicación necesite para funcionar correctamente.

Existen para resolver por ejemplo, la persistencia de datos, el acceso a servicios externos, o cualquier otra funcionalidad que la aplicación requiera para funcionar correctamente.

## SqlitePaymentRepository

Implementación del contrato `PaymentRepository` del dominio sobre SQLite mediante `better-sqlite3`, utilizada por la composición de la aplicación (`src/app.composition.ts`) para la persistencia de pagos.

- Métodos soportados: `create` (inserta `id`, `reference`, `amount`, `status`, `createdAt`, `updatedAt` y `customerId` con sentencias preparadas), `findById` y `findByReference` (ambos devuelven `null` cuando el pago no existe). Implementa todo el contrato `PaymentRepository`.
- El constructor resuelve la ruta como `databasePath ?? process.env.DATABASE_PATH ?? "data/clean-backend.sqlite"`, crea el directorio padre cuando la ruta es un archivo y ejecuta `CREATE TABLE IF NOT EXISTS payments` de forma idempotente al abrir la base. Abre su propia conexión sobre el mismo archivo que usuarios y productos.
- La tabla `payments` exige una referencia única (`UNIQUE`), importes positivos (`amount REAL CHECK (amount > 0)`) y estados acotados a `pending`, `completed` y `failed` (`CHECK`). Una referencia duplicada se traduce a `Error("Payment with reference <reference> already exists.")`; cualquier otro error de SQLite se propaga sin transformarse.
- Las fechas se persisten como ISO 8601 con `Date.toISOString()` y las filas recuperadas se reconstruyen con `Payment.fromPersistence`, que conserva identificador, estado y fechas sin generar otros nuevos. Las búsquedas por referencia usan la comparación binaria de SQLite, sensibles a mayúsculas.
- `close()` cierra la conexión; la composición registra ese cierre con `process.once("exit", ...)`.

`InMemoryPaymentRepository` sigue disponible en este directorio como implementación de referencia para pruebas y no está conectada a la aplicación.
