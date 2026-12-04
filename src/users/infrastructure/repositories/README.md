# Repositorios de infrastructure
Aqui es donde se encuentran las implementaciones concretas de los contratos definidos en el dominio, como repositorios, servicios externos, y cualquier otra dependencia que la aplicacion necesite para funcionar correctamente.

Existen para resolver por ejemplo, la persistencia de datos, el acceso a servicios externos, o cualquier otra funcionalidad que requiera la aplicacion para funcionar correctamente.

## SqliteUserRepository

Implementacion del contrato `UserRepository` del dominio sobre SQLite mediante `better-sqlite3`, utilizada por la composicion de la aplicacion (`src/app.composition.ts`) para la persistencia de usuarios.

- Metodos soportados: `create` (inserta `id`, `name`, `email` y `role` con sentencias preparadas) y `findByEmail` (devuelve `null` cuando el usuario no existe). `findById`, `update` y `delete` lanzan `Error("Method not implemented.")`.
- El constructor resuelve la ruta como `databasePath ?? process.env.DATABASE_PATH ?? "data/clean-backend.sqlite"`, crea el directorio padre cuando la ruta es un archivo y ejecuta `CREATE TABLE IF NOT EXISTS users` de forma idempotente al abrir la base.
- La tabla `users` exige un email unico (`UNIQUE`) y restringe los roles a `admin`, `user` y `sales` (`CHECK`). Un email duplicado se traduce a `Error("User with email <email> already exists.")`; cualquier otro error de SQLite se propaga sin transformarse.
- Las filas recuperadas se reconstruyen con `User.fromPersistence`, que conserva el identificador persistido sin generar uno nuevo.
- `close()` cierra la conexion; la composicion registra ese cierre con `process.once("exit", ...)`.

`InMemoryUserRepository` sigue disponible en este directorio como implementacion de referencia para pruebas y no esta conectada a la aplicacion.