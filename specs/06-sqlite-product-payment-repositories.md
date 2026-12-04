# SPEC 06 — Repositorios SQLite para productos y pagos

> **Estado:** Implementado
> **Depende de:** SPEC 04, SPEC 05
> **Fecha:** 2026-12-04
> **Objetivo:** Implementar persistencia SQLite para el CRUD de productos y la creación y consulta de pagos, conectando ambos módulos al mismo archivo de base de datos que usuarios.

## Alcance

**Incluye:**

- Añadir `PersistedProductData` y `Product.fromPersistence` en `src/products/domain/entities/product.entity.ts`.
- Añadir `PersistedPaymentData` y `Payment.fromPersistence` en `src/payments/domain/entities/payment.entity.ts`.
- Reconstruir ambas entidades sin generar identificadores nuevos y aplicando sus validaciones de dominio.
- Crear `SqliteProductRepository` en `src/products/infrastructure/repositories/sqlite.product-repository.ts`.
- Implementar todo el contrato `ProductRepository`: `create`, `findAll`, `findById`, `update` y `delete`.
- Crear `SqlitePaymentRepository` en `src/payments/infrastructure/repositories/sqlite.payment-repository.ts`.
- Implementar todo el contrato `PaymentRepository`: `create`, `findById` y `findByReference`.
- Crear automáticamente las tablas `products` y `payments` mediante `CREATE TABLE IF NOT EXISTS`.
- Resolver la ruta como `databasePath ?? process.env.DATABASE_PATH ?? "data/clean-backend.sqlite"` en ambos adaptadores.
- Utilizar conexiones independientes sobre el mismo archivo SQLite, siguiendo el patrón de `SqliteUserRepository`.
- Crear el directorio padre cuando la ruta corresponda a un archivo.
- Exponer `close()` en ambos repositorios.
- Persistir `images` como JSON, las fechas como ISO 8601 y los importes como `REAL`.
- Mantener los mensajes de error actuales para duplicados y actualizaciones de productos inexistentes.
- Sustituir los repositorios en memoria de productos y pagos en `src/app.composition.ts`.
- Registrar el cierre de las conexiones de usuarios, productos y pagos al terminar el proceso.
- Añadir pruebas de dominio, repositorios SQLite, persistencia entre instancias y endpoints HTTP.
- Actualizar los README de infraestructura afectados y `AGENTS.md`.

**Fuera del alcance:**

- Compartir una única instancia `Database` entre módulos.
- Refactorizar `SqliteUserRepository`.
- Modificar contratos de repositorio, casos de uso, controladores, esquemas o rutas existentes.
- Añadir endpoints, filtros, paginación u ordenación configurable.
- Añadir listado, actualización, eliminación o transiciones de estado de pagos.
- Relacionar `payments.customerId` con la tabla `users` mediante una clave foránea.
- Normalizar las imágenes en una tabla secundaria.
- Introducir importes en unidades mínimas, una librería decimal, ORM o migraciones versionadas.
- Eliminar los repositorios en memoria o añadir un selector configurable de persistencia.
- Añadir carga de archivos `.env`.

## Modelo de datos

Las entidades incorporan estas estructuras de reconstrucción:

```ts
interface PersistedProductData {
    id: string;
    name: string;
    price: number;
    stock: number;
    description: string;
    category: string;
    images: string[];
}

interface PersistedPaymentData {
    id: string;
    reference: string;
    amount: number;
    status: PaymentStatus;
    createdAt: Date;
    updatedAt: Date;
    customerId: string;
}
```

`Product.fromPersistence` conserva el identificador, aplica las validaciones existentes y devuelve una instancia congelada con una copia congelada de `images`.

`Payment.fromPersistence` conserva identificador, estado y fechas, valida los campos del dominio y comprueba que ambas fechas sean válidas.

Ninguna factoría invoca `globalThis.crypto.randomUUID()`.

La tabla de productos tendrá esta estructura:

```sql
CREATE TABLE IF NOT EXISTS products (
    id TEXT NOT NULL PRIMARY KEY,
    name TEXT NOT NULL,
    price REAL NOT NULL CHECK (price > 0),
    stock INTEGER NOT NULL CHECK (stock >= 0 AND stock = ROUND(stock)),
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    images TEXT NOT NULL
);
```

La tabla de pagos tendrá esta estructura:

```sql
CREATE TABLE IF NOT EXISTS payments (
    id TEXT NOT NULL PRIMARY KEY,
    reference TEXT NOT NULL UNIQUE,
    amount REAL NOT NULL CHECK (amount > 0),
    status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed')),
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,
    customerId TEXT NOT NULL
);
```

Convenios de persistencia:

- `products.images` contiene `JSON.stringify(product.images)` y conserva el orden del array.
- `payments.createdAt` y `payments.updatedAt` contienen `Date.toISOString()`.
- Las referencias conservan la sensibilidad a mayúsculas mediante la comparación binaria predeterminada de SQLite.
- `SqliteProductRepository.findAll()` utiliza `ORDER BY rowid` para reproducir el orden de inserción actual.
- `update` utiliza el número de filas afectadas para detectar un producto inexistente.
- `delete` devuelve `true` únicamente cuando se elimina una fila.
- Las operaciones internas síncronas conservan las firmas asíncronas de los contratos de dominio.
- Cada repositorio abre y cierra su propia conexión, pero los tres utilizan la misma ruta de archivo.

## Plan de implementación

1. Modificar `src/products/domain/entities/product.entity.ts` para añadir `PersistedProductData` y `Product.fromPersistence`; ampliar `tests/products/domain/entities/product.entity.test.ts` para comprobar conservación del ID, validaciones, imágenes y congelación.
2. Modificar `src/payments/domain/entities/payment.entity.ts` para añadir `PersistedPaymentData` y `Payment.fromPersistence`; ampliar `tests/payments/domain/entities/payment.entity.test.ts` para comprobar ID, estado, fechas y validaciones.
3. Crear el esqueleto de `SqliteProductRepository` con apertura de base, creación de tabla, sentencias de lectura y `close()`; implementar `findById` y `findAll`, dejando temporalmente las escrituras sin implementar y probando las consultas sobre una base `:memory:` vacía.
4. Implementar `SqliteProductRepository.create` con serialización JSON y traducción del ID duplicado; ampliar `tests/products/infrastructure/repositories/sqlite.product-repository.test.ts` para comprobar creación y recuperación completa por ID.
5. Implementar `update` y `delete` mediante filas afectadas; completar las pruebas con actualización parcial de la entidad, reemplazo completo de imágenes, producto inexistente, resultados booleanos, orden de inserción, creación del directorio padre y persistencia entre instancias.
6. Crear el esqueleto de `SqlitePaymentRepository` con apertura de base, creación de tabla, sentencias de lectura y `close()`; implementar `findById` y `findByReference`, incluyendo conversión de fechas y reconstrucción mediante `Payment.fromPersistence`.
7. Implementar `SqlitePaymentRepository.create` y traducir la referencia duplicada; crear `tests/payments/infrastructure/repositories/sqlite.payment-repository.test.ts` para cubrir ambas consultas, fechas, estado, referencias sensibles a mayúsculas, duplicados, persistencia entre instancias y propagación de otros errores SQLite.
8. Modificar `src/app.composition.ts` para instanciar `SqlitePaymentRepository` y `SqliteProductRepository`, conservar `SqliteUserRepository` y registrar el cierre de las tres conexiones.
9. Adaptar `tests/payments/presentation/routes/payment.routes.test.ts` y `tests/products/presentation/routes/product.routes.test.ts` para establecer `DATABASE_PATH=:memory:` antes de `createApp()` y restaurar el entorno al terminar, conservando todas las comprobaciones HTTP existentes.
10. Actualizar `src/payments/infrastructure/repositories/README.md`, `src/products/infrastructure/repositories/README.md` y `AGENTS.md` con los nuevos adaptadores, tablas, ruta compartida y cierre de conexiones.

## Criterios de aceptación

- [x] `Product.fromPersistence` devuelve una instancia congelada de `Product` con el identificador original y sin generar otro.
- [x] `Payment.fromPersistence` devuelve una instancia congelada de `Payment` con identificador, estado y fechas originales.
- [x] Ambas factorías aplican las validaciones de sus entidades y rechazan fechas inválidas en pagos.
- [x] Las tablas `products` y `payments` se crean de forma idempotente con las columnas y restricciones definidas.
- [x] Los tres repositorios SQLite resuelven la ruta mediante `DATABASE_PATH` o `data/clean-backend.sqlite`.
- [x] Cada repositorio crea el directorio padre de una ruta de archivo inexistente.
- [x] `SqliteProductRepository` implementa las cinco operaciones de `ProductRepository`.
- [x] Un producto recuperado conserva todos sus campos y el orden de sus imágenes.
- [x] `findAll()` devuelve los productos en orden de inserción y devuelve `[]` cuando la tabla está vacía.
- [x] Actualizar un producto inexistente lanza `Error("Product with id <id> does not exist.")`.
- [x] Crear un producto con ID duplicado lanza `Error("Product with id <id> already exists.")`.
- [x] `delete()` devuelve `true` al eliminar y `false` cuando el producto no existe.
- [x] `SqlitePaymentRepository` crea y recupera pagos por ID y referencia.
- [x] Las fechas recuperadas representan exactamente los instantes persistidos.
- [x] Una referencia duplicada lanza `Error("Payment with reference <reference> already exists.")`.
- [x] Las referencias que solo difieren en mayúsculas pueden coexistir y las búsquedas distinguen mayúsculas.
- [x] Los errores SQLite no correspondientes a los duplicados traducidos se propagan sin transformarse.
- [x] Productos y pagos permanecen disponibles después de cerrar una instancia y abrir otra sobre el mismo archivo.
- [x] `createApp()` utiliza SQLite para usuarios, productos y pagos y registra los tres cierres.
- [x] Los repositorios en memoria y sus pruebas permanecen sin cambios funcionales.
- [x] Las pruebas HTTP de productos y pagos usan `:memory:` y conservan sus resultados actuales.
- [x] Los README afectados y `AGENTS.md` describen la nueva persistencia.
- [x] Las pruebas específicas de los dos adaptadores SQLite terminan correctamente.
- [x] `npm.cmd test` termina correctamente.
- [x] `npx.cmd tsc --noEmit` termina sin errores.

## Decisiones tomadas y descartadas

- **Sí:** compartir el archivo SQLite mediante conexiones independientes, porque reproduce el patrón actual con cambios mínimos.
- **No:** compartir una instancia `Database`, porque obligaría a refactorizar usuarios y centralizar la propiedad de la conexión.
- **Sí:** añadir factorías `fromPersistence`, porque conservan identificadores y datos sin confundir creación con reconstrucción.
- **Sí:** validar al reconstruir, porque una fila modificada externamente no debe producir una entidad inválida.
- **Sí:** serializar `images` como JSON, porque conserva el array y su orden sin ampliar el modelo relacional.
- **No:** crear `product_images`, porque añadiría consultas y transacciones innecesarias para el contrato actual.
- **Sí:** usar `REAL` para importes y ISO 8601 para fechas, porque mantiene los tipos públicos actuales.
- **No:** cambiar a unidades mínimas o librerías decimales, porque alteraría decisiones de dominio no solicitadas.
- **Sí:** reflejar las invariantes principales mediante `CHECK`, complementando la validación de dominio.
- **Sí:** mantener los mensajes actuales de los repositorios en memoria, porque evita cambios observables en los adaptadores.
- **Sí:** usar `ORDER BY rowid`, porque reproduce el orden de inserción sin añadir campos al dominio.
- **No:** modificar endpoints o contratos de aplicación, porque la funcionalidad HTTP ya existe.
- **Sí:** conservar los repositorios en memoria, porque siguen siendo útiles para pruebas.
- **No:** añadir migraciones, ORM, selector de persistencia o carga `.env`, porque exceden esta especificación.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| Varias conexiones escriben concurrentemente en el mismo archivo | Las operaciones son síncronas y breves; cualquier bloqueo o error SQLite se propaga sin fallback silencioso. |
| Una base existente contiene tablas incompatibles | `CREATE TABLE IF NOT EXISTS` no migra esquemas; los cambios incompatibles requerirán otra especificación. |
| Una fila contiene JSON o fechas inválidas | La lectura falla visiblemente durante el parseo o la reconstrucción, sin reparar datos silenciosamente. |
| `REAL` hereda limitaciones de precisión monetaria | Se acepta para mantener la paridad con `number`; una exigencia contable mayor requerirá otro diseño. |
| Las pruebas dejan conexiones o archivos abiertos | Cada prueba cierra sus repositorios antes de eliminar los archivos temporales. |

## Qué **no** incluye esta especificación

- Conexión SQLite compartida entre módulos.
- Cambios en `SqliteUserRepository`.
- Nuevas operaciones o endpoints de pagos.
- Nuevos contratos HTTP o de aplicación.
- Claves foráneas entre módulos.
- Tabla separada para imágenes.
- Migraciones versionadas, ORM o selector de persistencia.
- Eliminación de los repositorios en memoria.
- Nuevo modelo de precisión monetaria.

Cada uno de esos elementos, si finalmente se necesita, deberá tener su propia especificación.
