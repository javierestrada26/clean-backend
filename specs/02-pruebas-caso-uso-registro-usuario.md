# SPEC 02 — Pruebas del caso de uso de registro de usuarios

> **Estado:** Implementado
> **Depende de:** Ninguna
> **Fecha:** 2026-12-02
> **Objetivo:** Añadir cuatro pruebas unitarias para verificar el registro correcto y los rechazos por email duplicado, nombre vacío y email inválido en `RegisterUserUseCase`.

## Alcance

**Incluye:**

- Crear `tests/users/application/use-cases/register-user.use-case.test.ts`.
- Utilizar un mock local de `UserRepository`, construido con `vi.fn()`, para aislar el caso de uso.
- Comprobar el registro correcto usando nombre y email sin normalizar.
- Verificar el usuario devuelto y las llamadas a `findByEmail` y `create` durante el registro correcto.
- Comprobar que un email duplicado rechaza con `ConflictError` y el mensaje exacto `User with this email already exists`.
- Comprobar que un nombre vacío o un email inválido rechazan con `ValidationError` y sin llamadas al repositorio.

**Fuera del alcance:**

- Modificar cualquier archivo de `src/`.
- Modificar la configuración de Vitest o TypeScript.
- Utilizar `InMemoryUserRepository` o añadir pruebas de integración.
- Probar la propagación de errores producidos por `findByEmail` o `create`.
- Fijar los mensajes exactos de validación definidos por la entidad `User`.
- Crear factorías, mocks o utilidades de prueba fuera del nuevo archivo.
- Añadir otros casos de uso o ampliar la cobertura de la entidad `User`.

## Modelo de datos

Esta especificación no introduce nuevas estructuras de datos.

Las pruebas reutilizan la entidad `User`, creada indirectamente mediante `RegisterUserUseCase` o directamente mediante `User.create` para preparar el escenario de email duplicado.

El doble del repositorio implementa el contrato existente `UserRepository` y vive únicamente dentro del archivo de pruebas.

## Plan de implementación

1. Crear `tests/users/application/use-cases/register-user.use-case.test.ts` con las importaciones de Vitest, `RegisterUserUseCase`, `User`, los errores de dominio y el contrato `UserRepository`; preparar el mock local y añadir la prueba de registro correcto con la entrada `   John Doe   ` y `JOHN.DOE@EXAMPLE.COM`, verificando el resultado `John Doe` y `john.doe@example.com`, la búsqueda por el email normalizado y la creación del mismo usuario devuelto.
2. Añadir al mismo archivo la prueba de email duplicado, configurando `findByEmail` para devolver un usuario existente y verificando el rechazo con `ConflictError`, el mensaje exacto `User with this email already exists` y la ausencia de llamadas a `create`.
3. Añadir las pruebas de nombre vacío y email inválido, verificando en ambos casos el rechazo con `ValidationError` y la ausencia de llamadas a `findByEmail` y `create`.

## Criterios de aceptación

- [x] El nuevo `describe` contiene exactamente cuatro pruebas.
- [x] El registro correcto devuelve una instancia de `User` con nombre `John Doe` y email `john.doe@example.com`.
- [x] El registro correcto llama a `findByEmail` con `john.doe@example.com`.
- [x] El registro correcto llama una vez a `create` con el mismo usuario devuelto por `execute`.
- [x] El email duplicado rechaza con `ConflictError` y el mensaje exacto `User with this email already exists`.
- [x] El email duplicado no produce ninguna llamada a `create`.
- [x] El nombre vacío rechaza con `ValidationError` y no produce llamadas a `findByEmail` ni a `create`.
- [x] El email inválido rechaza con `ValidationError` y no produce llamadas a `findByEmail` ni a `create`.
- [x] `npm.cmd test -- tests/users/application/use-cases/register-user.use-case.test.ts` termina correctamente con cuatro pruebas superadas.
- [x] `npm.cmd test` termina correctamente.
- [x] `npx.cmd tsc --noEmit` termina sin errores.
- [x] La implementación de esta especificación no modifica ningún archivo de `src/`.

## Decisiones tomadas y descartadas

- **Sí:** utilizar un mock del contrato `UserRepository`, porque permite probar la orquestación del caso de uso de forma aislada.
- **No:** utilizar `InMemoryUserRepository`, porque convertiría las pruebas en pruebas de integración con ese repositorio.
- **Sí:** verificar tanto los resultados como las interacciones con el repositorio, porque esas llamadas forman parte de la responsabilidad del caso de uso.
- **Sí:** usar datos sin normalizar en el registro correcto, porque permite comprobar que la búsqueda y el usuario devuelto utilizan el email normalizado.
- **No:** repetir combinaciones adicionales de normalización, porque ya pertenecen a la cobertura de la entidad `User`.
- **Sí:** fijar el tipo y el mensaje exacto del error de email duplicado, porque ambos los define directamente `RegisterUserUseCase`.
- **No:** fijar los mensajes exactos de nombre vacío y email inválido, porque esos textos pertenecen a la validación de `User`.
- **Sí:** limitar la cobertura a los cuatro casos acordados.
- **No:** añadir errores genéricos del repositorio, porque quedan fuera del comportamiento seleccionado para esta suite.
- **No:** modificar código de producción, ya que el objetivo es exclusivamente añadir pruebas al comportamiento existente.

## Qué **no** incluye esta especificación

- Cambios en `RegisterUserUseCase`, `User`, `UserRepository` o sus implementaciones.
- Pruebas de integración con `InMemoryUserRepository`.
- Pruebas de errores de lectura o escritura del repositorio.
- Cobertura adicional distinta de los cuatro casos acordados.
- Cambios en la configuración de Vitest o TypeScript.

Cada uno de esos elementos, si finalmente se necesita, deberá tener su propia especificación.
