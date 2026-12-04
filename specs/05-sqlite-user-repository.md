# SPEC 05 — Repositorio de usuarios con SQLite

> **Estado:** Implementado
> **Depende de:** SPEC 03
> **Fecha:** 2026-12-04
> **Objetivo:** Implementar persistencia SQLite para crear y consultar usuarios por email y conectarla a los endpoints actuales mediante `better-sqlite3`.

## Alcance

**Incluye:**

- Añadir `@types/better-sqlite3` como dependencia de desarrollo, conservando la dependencia existente `better-sqlite3` en la versión `^13.2.0`.
- Añadir `PersistedUserData` y `User.fromPersistence` en `src/users/domain/entities/user.entity.ts`.
- Reconstruir usuarios persistidos sin generar un UUID nuevo y aplicando las validaciones existentes de nombre, email y rol.
- Crear `SqliteUserRepository` en `src/users/infrastructure/repositories/sqlite.user-repository.ts`.
- Implementar únicamente `create` y `findByEmail` del contrato `UserRepository`.
- Crear automáticamente la tabla `users` mediante `CREATE TABLE IF NOT EXISTS` al abrir la base de datos.
- Garantizar la unicidad del email mediante una restricción SQLite.
- Traducir un email duplicado al mismo `Error` y mensaje que expone actualmente `InMemoryUserRepository`.
- Exponer `SqliteUserRepository.close()` para cerrar explícitamente la conexión.
- Leer la ruta desde `DATABASE_PATH`, usando `data/clean-backend.sqlite` cuando la variable no esté definida.
- Crear el directorio padre cuando la ruta corresponda a un archivo.
- Sustituir `InMemoryUserRepository` por `SqliteUserRepository` en `src/app.composition.ts`.
- Registrar el cierre de la conexión al terminar el proceso.
- Añadir pruebas de reconstrucción de la entidad, del repositorio SQLite y de los endpoints HTTP de usuarios.
- Probar la persistencia entre instancias usando un archivo temporal y `:memory:` en el resto de las pruebas.
- Ignorar el directorio local `data/` en `.gitignore`.
- Actualizar `src/users/infrastructure/repositories/README.md` y `AGENTS.md` con la persistencia y configuración nuevas.

**Fuera del alcance:**

- Implementar `findById`, `update` o `delete`.
- Modificar el contrato `UserRepository`, los casos de uso, controladores, esquemas o rutas de usuarios.
- Eliminar o cambiar `InMemoryUserRepository` y sus pruebas existentes.
- Añadir selección configurable entre memoria y SQLite.
- Migrar pagos o productos a SQLite.
- Introducir un ORM, un sistema de migraciones versionadas o una conexión compartida entre módulos.
- Añadir carga de archivos `.env`; `DATABASE_PATH` se leerá directamente de `process.env`.
- Validar que el identificador persistido tenga formato UUID v4.
- Añadir listado de usuarios, paginación o nuevos endpoints.

## Modelo de datos

La entidad reutiliza `UserRole` y añade esta entrada explícita para persistencia:

```ts
interface PersistedUserData {
    id: string;
    name: string;
    email: string;
    role: UserRole;
}
```

`User.fromPersistence(input: PersistedUserData): User` aplica las mismas limpiezas y validaciones de nombre, email y rol que `User.create`.

La factoría conserva exactamente `input.id`, no invoca `globalThis.crypto.randomUUID()` y devuelve una instancia congelada de `User`.

La tabla SQLite se crea con esta estructura:

```sql
CREATE TABLE IF NOT EXISTS users (
    id TEXT NOT NULL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('admin', 'user', 'sales'))
);
```

No se añaden columnas de fechas ni otros campos porque no forman parte de la entidad actual.

El repositorio utiliza sentencias preparadas:

- `create` inserta `id`, `name`, `email` y `role`.
- `findByEmail` selecciona una fila por email y devuelve `null` si no existe.
- Una fila encontrada se convierte mediante `User.fromPersistence` para conservar el identificador y devolver una instancia real de `User`.
- El email ya normalizado por la entidad y por el caso de uso se persiste sin transformaciones adicionales del repositorio.

La API pública del repositorio queda así:

```ts
class SqliteUserRepository implements UserRepository {
    constructor(databasePath?: string);
    create(user: User): Promise<void>;
    findByEmail(email: string): Promise<User | null>;
    close(): void;
}
```

El constructor resuelve la ruta como `databasePath ?? process.env.DATABASE_PATH ?? "data/clean-backend.sqlite"`.

Las operaciones internas de `better-sqlite3` son síncronas, pero `create` y `findByEmail` conservan las firmas asíncronas del contrato de dominio.

## Plan de implementación

1. Ejecutar `npm.cmd install --save-dev @types/better-sqlite3` para actualizar `package.json` y `package-lock.json`, sin cambiar la versión existente de `better-sqlite3`.
2. Modificar `src/users/domain/entities/user.entity.ts` para añadir `PersistedUserData` y `User.fromPersistence`, reutilizando las reglas existentes sin alterar `User.create`; ampliar `tests/users/domain/entities/user.entity.test.ts` para comprobar conservación del ID, reconstrucción de todos los campos, congelación y validaciones.
3. Crear `src/users/infrastructure/repositories/sqlite.user-repository.ts` con la apertura de la base de datos, la creación del directorio padre para rutas de archivo, la inicialización idempotente de `users`, el método `close()` y los métodos no soportados conservando `Error("Method not implemented.")`; crear `tests/users/infrastructure/repositories/sqlite.user-repository.test.ts` y comprobar que un email inexistente devuelve `null` usando `:memory:`.
4. Completar `create` y `findByEmail` con sentencias preparadas y mapeo de filas a `User.fromPersistence`; traducir solamente la violación única de email a `Error("User with email <email> already exists.")` y dejar propagar los demás errores de SQLite.
5. Ampliar `tests/users/infrastructure/repositories/sqlite.user-repository.test.ts` para cubrir creación y recuperación, conservación del UUID, instancia de `User`, email duplicado con mensaje exacto y persistencia al cerrar una instancia y abrir otra sobre el mismo archivo temporal; cerrar cada conexión y limpiar los archivos temporales en las pruebas.
6. Modificar `src/app.composition.ts` para instanciar `SqliteUserRepository` solamente para usuarios y registrar su cierre con `process.once("exit", ...)`; mantener pagos y productos en memoria y añadir `data/` a `.gitignore`.
7. Crear `tests/users/presentation/routes/user.routes.test.ts` siguiendo el patrón de servidor en puerto efímero y `fetch` nativo; configurar `DATABASE_PATH=:memory:` antes de llamar a `createApp()`, restaurar el entorno al terminar y cubrir `POST /users` con `201`, `GET /users/:email` con `200` y el mismo UUID, email inexistente con `404` y registro duplicado con `409`.
8. Actualizar `src/users/infrastructure/repositories/README.md` con la clase, los métodos soportados, `DATABASE_PATH`, la ruta predeterminada y el cierre; actualizar `AGENTS.md` para indicar que la aplicación usa SQLite para usuarios y que los demás módulos continúan en memoria.

## Criterios de aceptación

- [x] `better-sqlite3` permanece en `^13.2.0` y `@types/better-sqlite3` está declarado como dependencia de desarrollo.
- [x] `User.fromPersistence` devuelve una instancia congelada de `User` con el mismo `id`, `name`, `email` y `role` persistidos.
- [x] `User.fromPersistence` no genera un UUID nuevo.
- [x] `User.fromPersistence` aplica las validaciones existentes de nombre, email y rol.
- [x] La tabla `users` contiene exactamente las columnas `id`, `name`, `email` y `role`, con email único y roles restringidos a `admin`, `user` y `sales`.
- [x] La inicialización puede ejecutarse más de una vez sobre el mismo archivo sin fallar ni duplicar estructuras.
- [x] `SqliteUserRepository.findByEmail` devuelve `null` cuando el usuario no existe.
- [x] Después de `create`, `findByEmail` devuelve una instancia de `User` con el UUID original.
- [x] Un segundo usuario con el mismo email rechaza con `Error("User with email <email> already exists.")`.
- [x] Los errores SQLite distintos del duplicado de email no se transforman en un falso duplicado.
- [x] Un usuario sigue disponible después de cerrar el repositorio y abrir otra instancia sobre el mismo archivo.
- [x] `findById`, `update` y `delete` permanecen sin implementar.
- [x] `close()` cierra la conexión y permite liberar los archivos temporales utilizados por las pruebas.
- [x] Si `DATABASE_PATH` está definida, la composición utiliza esa ruta; en caso contrario utiliza `data/clean-backend.sqlite`.
- [x] La aplicación crea el directorio padre de una ruta de archivo cuando no existe.
- [x] `POST /users` y `GET /users/:email` funcionan con `SqliteUserRepository` y conservan el mismo UUID.
- [x] El registro HTTP duplicado devuelve `409` y la consulta de un email inexistente devuelve `404`.
- [x] `InMemoryUserRepository`, sus pruebas y los repositorios de pagos y productos permanecen sin cambios funcionales.
- [x] El directorio `data/` está ignorado por Git.
- [x] `src/users/infrastructure/repositories/README.md` y `AGENTS.md` describen la nueva configuración.
- [x] `npm.cmd test -- tests/users/domain/entities/user.entity.test.ts` termina correctamente.
- [x] `npm.cmd test -- tests/users/infrastructure/repositories/sqlite.user-repository.test.ts` termina correctamente.
- [x] `npm.cmd test -- tests/users/presentation/routes/user.routes.test.ts` termina correctamente.
- [x] `npm.cmd test` termina correctamente.
- [x] `npx.cmd tsc --noEmit` termina sin errores.

## Decisiones tomadas y descartadas

- **Sí:** utilizar `better-sqlite3`, porque ya es una dependencia del proyecto y ofrece sentencias preparadas y acceso síncrono a SQLite.
- **Sí:** añadir `@types/better-sqlite3`, porque el paquete no incluye soporte oficial de tipos TypeScript.
- **No:** introducir un ORM, porque el repositorio solo necesita una inserción y una consulta por email.
- **Sí:** limitar la implementación a `create` y `findByEmail`, porque reproduce la funcionalidad actualmente disponible sin ampliar usuarios.
- **No:** implementar `findById`, `update` ni `delete`, porque requieren comportamiento nuevo no solicitado.
- **Sí:** añadir `User.fromPersistence`, porque reconstruye la entidad sin mezclar creación y persistencia y sin cambiar su UUID.
- **No:** hacer público el constructor de `User`, porque debilitaría la encapsulación existente.
- **No:** reconstruir mediante `User.create`, porque generaría un identificador diferente al persistido.
- **Sí:** aplicar las reglas actuales al reconstruir, porque las filas deben producir entidades válidas aunque la base se haya modificado externamente.
- **No:** exigir UUID v4 en `fromPersistence`, porque esa validación adicional no se seleccionó para esta especificación.
- **Sí:** usar `DATABASE_PATH` con valor predeterminado `data/clean-backend.sqlite`, porque permite aislar las pruebas sin fijar una ruta de producción en el código de los casos de uso.
- **No:** añadir un cargador `.env`, porque no es necesario para leer una variable de entorno ya proporcionada por el proceso.
- **Sí:** crear la tabla de forma automática e idempotente, porque esta primera versión tiene un único esquema sencillo.
- **No:** añadir migraciones versionadas, porque ampliarían el alcance; cualquier cambio incompatible de esquema deberá tratarse posteriormente.
- **Sí:** traducir el email duplicado al error genérico actual, porque mantiene el comportamiento observable de `InMemoryUserRepository`.
- **No:** exponer `SqliteError` ni cambiarlo por `ConflictError`, porque ambas opciones romperían la paridad seleccionada para el repositorio.
- **Sí:** conectar SQLite en `app.composition.ts` solo para usuarios, porque el resto de los módulos queda expresamente fuera del alcance.
- **No:** eliminar el repositorio en memoria, porque sigue siendo útil para pruebas y no existe un selector de implementación.
- **Sí:** exponer `close()` y registrar el cierre al salir del proceso, porque la conexión tiene un propietario claro y las pruebas pueden liberar archivos temporales.
- **No:** inyectar una conexión `Database` compartida, porque todavía no existe otro repositorio SQLite que la necesite.
- **Sí:** probar `:memory:` y la reapertura de un archivo temporal, porque se validan tanto el comportamiento del adaptador como la persistencia real.
- **Sí:** probar los endpoints con `fetch` nativo y `DATABASE_PATH=:memory:`, porque se valida la vertical HTTP sin escribir una base de pruebas en el directorio del proyecto.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| La instalación del módulo nativo falla por toolchain o plataforma | Mantener Node.js 24 como requisito y validar la instalación de `better-sqlite3` junto con sus tipos antes de modificar el adaptador. |
| El directorio o archivo SQLite no tiene permisos | La apertura fallará al arrancar en lugar de recurrir silenciosamente a memoria; el error original quedará visible. |
| Una base existente tiene una tabla `users` incompatible | `CREATE TABLE IF NOT EXISTS` no migra esquemas; esta especificación exige el esquema definido y deja las migraciones para trabajo posterior. |
| Dos registros concurrentes superan la comprobación previa del caso de uso | La restricción `UNIQUE` conserva la integridad y traduce el duplicado del repositorio; el mapeo HTTP de esa carrera extrema no se amplía en esta especificación. |
| Las pruebas dejan conexiones o archivos abiertos | Cada prueba de archivo cierra sus repositorios antes de limpiar y la composición registra el cierre al salir del proceso. |

## Qué **no** incluye esta especificación

- Búsqueda por identificador.
- Actualización o eliminación de usuarios.
- Nuevos endpoints ni cambios en los contratos existentes.
- Migración de pagos o productos a SQLite.
- Eliminación del repositorio en memoria.
- Selector entre persistencia en memoria y SQLite.
- Sistema de migraciones, ORM o conexión compartida.
- Carga de archivos `.env`.
- Validación UUID v4 durante la reconstrucción.

Cada uno de esos elementos, si finalmente se necesita, deberá tener su propia especificación.
