# SPEC 07 — Composición por feature para la raíz de la aplicación

> **Estado:** Implementado
> **Depende de:** SPEC 06
> **Fecha:** 2026-12-04
> **Objetivo:** Extraer una raíz de composición independiente para usuarios, pagos y productos de modo que `src/app.composition.ts` solo monte los módulos y coordine el cierre de las conexiones SQLite.

## Alcance

**Incluye:**

- Crear `src/users/user.composition.ts` con la factoría `createUsersModule()`.
- Crear `src/payments/payment.composition.ts` con la factoría `createPaymentsModule()`.
- Crear `src/products/product.composition.ts` con la factoría `createProductsModule()`.
- Instanciar dentro de cada factoría el repositorio SQLite correspondiente, sus casos de uso, sus controladores y su router mediante la factoría de rutas existente.
- Devolver desde cada factoría un objeto con `router` y `close`, donde `close` cierra únicamente la conexión SQLite de ese módulo.
- Reducir `src/app.composition.ts` a crear los tres módulos, montar sus routers en `/users`, `/payments` y `/products`, mantener las rutas públicas y registrar un único `process.once("exit", ...)` que ejecute los tres cierres.
- Conservar los prefijos HTTP, el orden de montaje y el orden interno de las rutas existente, incluida la declaración de `GET /payments/reference/:reference` antes de `GET /payments/:id`.
- Conservar las conexiones SQLite independientes y la resolución de ruta `databasePath ?? process.env.DATABASE_PATH ?? "data/clean-backend.sqlite"`.
- Descartar los comentarios `TODO` de `src/app.composition.ts` que describen trabajo ya implementado.
- Actualizar `AGENTS.md` con la nueva estructura de composición.
- Validar el refactor con las pruebas HTTP existentes, `npm.cmd test` y `npx.cmd tsc --noEmit`.

**Fuera del alcance:**

- Modificar contratos de dominio, casos de uso, controladores, esquemas, rutas o repositorios.
- Cambiar endpoints, respuestas HTTP o mensajes de error.
- Introducir un contenedor de dependencias, factorías por capa o archivos `index.ts` (barrels).
- Añadir un selector configurable entre memoria y SQLite.
- Compartir una única conexión SQLite entre módulos.
- Añadir pruebas nuevas para las factorías de composición.
- Actualizar los README de las features.
- Implementar funcionalidad nueva en usuarios, pagos o productos.

## Modelo de datos

Esta funcionalidad no introduce nuevas estructuras de datos de dominio. Reutiliza las entidades y repositorios definidos en las especificaciones anteriores.

La única estructura nueva es el contrato de cada factoría de composición, sin crear tipos exportados adicionales:

- `createUsersModule()` devuelve un objeto con `router` y `close()`.
- `createPaymentsModule()` devuelve un objeto con `router` y `close()`.
- `createProductsModule()` devuelve un objeto con `router` y `close()`.

Cada `close()` delega en el método `close()` del repositorio SQLite que posee ese módulo.

## Plan de implementación

1. Crear `src/users/user.composition.ts` con `createUsersModule()`, trasladando la construcción del repositorio, casos de uso, controladores y router de usuarios; modificar `src/app.composition.ts` para usar el módulo y ejecutar `npm.cmd test -- tests/users/presentation/routes/user.routes.test.ts`.
2. Crear `src/payments/payment.composition.ts` con `createPaymentsModule()`, trasladando la construcción del módulo de pagos y conectándolo desde `src/app.composition.ts`; ejecutar `npm.cmd test -- tests/payments/presentation/routes/payment.routes.test.ts`.
3. Crear `src/products/product.composition.ts` con `createProductsModule()`, trasladando la construcción del módulo de productos y conectándolo desde `src/app.composition.ts`; ejecutar `npm.cmd test -- tests/products/presentation/routes/product.routes.test.ts`.
4. Dejar `src/app.composition.ts` solo con la creación de los tres módulos, el montaje de routers, las rutas públicas y un único `process.once("exit", ...)` con los tres cierres; ejecutar `npm.cmd test`.
5. Actualizar `AGENTS.md` describiendo los tres archivos de composición, el contrato `router`/`close` y la responsabilidad reducida de `src/app.composition.ts`.
6. Ejecutar `npx.cmd tsc --noEmit` y confirmar que el proyecto compila sin errores.

## Criterios de aceptación

- [x] `src/users/user.composition.ts` existe y expone `createUsersModule()`.
- [x] `src/payments/payment.composition.ts` existe y expone `createPaymentsModule()`.
- [x] `src/products/product.composition.ts` existe y expone `createProductsModule()`.
- [x] Cada factoría devuelve un objeto con `router` y `close`.
- [x] Cada `close()` cierra la conexión SQLite de su propio módulo.
- [x] `src/app.composition.ts` no importa repositorios, casos de uso, controladores ni factorías de rutas de las features.
- [x] `src/app.composition.ts` mantiene `createPublicRoutes()` y los prefijos `/users`, `/payments` y `/products`.
- [x] `GET /payments/reference/:reference` sigue declarado antes que `GET /payments/:id`.
- [x] Existe un único `process.once("exit", ...)` que ejecuta los tres cierres.
- [x] Los tres repositorios SQLite siguen abriendo conexiones independientes sobre la misma ruta de base de datos.
- [x] No cambia ningún endpoint, contrato de dominio, caso de uso, controlador, esquema, ruta o repositorio existente.
- [x] `AGENTS.md` describe la nueva estructura de composición.
- [x] `npm.cmd test` termina correctamente.
- [x] `npx.cmd tsc --noEmit` termina sin errores.

## Decisiones tomadas y descartadas

- **Sí:** una raíz de composición por feature, porque cada módulo gana autonomía y `src/app.composition.ts` deja de conocer más de veinte clases concretas.
- **No:** factorías por capa, porque dejarían la coordinación de todos los detalles en un único lugar y no resolverían la legibilidad.
- **No:** archivos `index.ts` (barrels), porque solo ocultarían las importaciones sin reducir el cuerpo ni el acoplamiento de `createApp`.
- **No:** contenedor de dependencias ni librería de inyección, porque el proyecto resuelve el cableado con composición manual y no necesita infraestructura adicional.
- **Sí:** nombres de archivo singulares (`user.composition.ts`, `payment.composition.ts`, `product.composition.ts`), porque siguen el patrón de `user.routes.ts`, `payment.routes.ts` y `product.routes.ts`.
- **Sí:** contrato `{ router, close }`, porque mantiene explícito qué recurso posee cada módulo y deja el ciclo de vida centralizado en la aplicación.
- **No:** que cada módulo registre su propio `process.once("exit", ...)`, porque dispersaría el ciclo de vida y acumularía varios listeners.
- **Sí:** mantener las conexiones SQLite independientes, porque reproduce el comportamiento de la SPEC 06 sin ampliar el alcance.
- **No:** compartir una instancia de base de datos, porque obligaría a refactorizar los repositorios y quedó descartado en especificaciones previas.
- **Sí:** conservar las rutas, controladores y casos de uso sin cambios, porque este es un refactor estructural puro.
- **No:** añadir pruebas nuevas de composición, porque las pruebas HTTP existentes cubren el flujo completo y el objetivo es no ampliar el alcance.
- **Sí:** descartar los comentarios `TODO` de `src/app.composition.ts`, porque describen trabajo ya implementado y quedarían obsoletos.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| Mover la construcción de cada módulo altera el orden de montaje o de rutas | Se refactoriza feature por feature y se ejecutan las pruebas HTTP de cada módulo tras cada paso. |
| `createApp()` se invoca varias veces en las pruebas y acumula listeners `exit` | Se mantiene un único listener por llamada, igual que el comportamiento actual, y las pruebas cierran sus recursos. |
| Los archivos de composición cruzan capas dentro de cada feature | Se documentan como raíces de composición, no como parte del dominio, y las dependencias de dominio siguen apuntando hacia adentro. |

## Qué **no** incluye esta especificación

- Cambios en endpoints o contratos existentes.
- Contenedor de dependencias ni archivos barrel.
- Selector configurable de persistencia.
- Conexión SQLite compartida entre módulos.
- Pruebas nuevas para las factorías de composición.
- Funcionalidad nueva en usuarios, pagos o productos.

Cada uno de esos elementos, si finalmente se necesita, deberá tener su propia especificación.
