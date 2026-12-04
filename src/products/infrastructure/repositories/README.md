# Repositorios de infrastructure
Aquí es donde se encuentran las implementaciones concretas de los contratos definidos en el dominio, como repositorios, servicios externos, y cualquier otra dependencia que la aplicación necesite para funcionar correctamente.

Existen para resolver por ejemplo, la persistencia de datos, el acceso a servicios externos, o cualquier otra funcionalidad que la aplicación requiera para funcionar correctamente.

## SqliteProductRepository

Implementación del contrato `ProductRepository` del dominio sobre SQLite mediante `better-sqlite3`, utilizada por la composición de la aplicación (`src/app.composition.ts`) para la persistencia de productos.

- Métodos soportados: todo el contrato `ProductRepository` — `create`, `findAll` (orden de inserción con `ORDER BY rowid`), `findById` (devuelve `null` cuando el producto no existe), `update` y `delete`.
- El constructor resuelve la ruta como `databasePath ?? process.env.DATABASE_PATH ?? "data/clean-backend.sqlite"`, crea el directorio padre cuando la ruta es un archivo y ejecuta `CREATE TABLE IF NOT EXISTS products` de forma idempotente al abrir la base. Abre su propia conexión sobre el mismo archivo que usuarios y pagos.
- La tabla `products` exige precios positivos (`price REAL CHECK (price > 0)`) y stock entero no negativo (`stock INTEGER CHECK (stock >= 0 AND stock = ROUND(stock))`). Un id duplicado se traduce a `Error("Product with id <id> already exists.")`; actualizar un producto inexistente lanza `Error("Product with id <id> does not exist.")` (detectado por filas afectadas) y `delete` devuelve `true` solo cuando elimina una fila. Cualquier otro error de SQLite se propaga sin transformarse.
- `images` se persiste como JSON con `JSON.stringify`, conservando el orden del array, y las filas recuperadas se reconstruyen con `Product.fromPersistence`, que conserva el identificador sin generar uno nuevo.
- `close()` cierra la conexión; la composición registra ese cierre con `process.once("exit", ...)`.

`InMemoryProductRepository` sigue disponible en este directorio como implementación de referencia para pruebas y no está conectada a la aplicación.
