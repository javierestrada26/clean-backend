# SPEC 01 — Pruebas del repositorio de usuarios en memoria

> **Estado:** Implementado
> **Depende de:** Ninguna
> **Fecha:** 2026-12-02
> **Objetivo:** Añadir únicamente tres pruebas para verificar el comportamiento actualmente implementado de `InMemoryUserRepository`.

## Alcance

**Incluye:**

- Crear `tests/users/infrastructure/repositories/in-memory.user-repository.test.ts`.
- Comprobar que `findByEmail` devuelve `null` cuando el usuario no existe.
- Comprobar que `create` almacena un usuario y que `findByEmail` permite recuperarlo.
- Comprobar que `create` rechaza un email duplicado con el mensaje exacto `User with email <email> already exists.`, sustituyendo `<email>` por el email utilizado.

**Fuera del alcance:**

- Modificar `src/users/infrastructure/repositories/in-memory.user-repository.ts`.
- Implementar o probar `findById`, `update` y `delete`.
- Añadir pruebas sobre aislamiento entre instancias.
- Añadir pruebas sobre normalización de mayúsculas o espacios en `findByEmail`.
- Modificar la configuración de Vitest o TypeScript.
- Crear factorías, mocks o utilidades de prueba adicionales.

## Modelo de datos

Esta especificación no introduce nuevas estructuras de datos.

Las pruebas reutilizan la entidad `User`, creada mediante `User.create`, y una instancia nueva de `InMemoryUserRepository` para cada caso.

## Plan de implementación

1. Crear `tests/users/infrastructure/repositories/in-memory.user-repository.test.ts` con las importaciones de Vitest, `User` e `InMemoryUserRepository`; añadir los casos de usuario inexistente y de creación seguida de recuperación por email.
2. Añadir al mismo archivo el caso de creación duplicada, verificando el rechazo y el mensaje exacto `User with email john.doe@example.com already exists.`.

## Criterios de aceptación

- [ ] El nuevo `describe` contiene exactamente tres pruebas.
- [ ] La búsqueda de un email inexistente devuelve `null`.
- [ ] Después de crear un usuario, `findByEmail(user.email)` devuelve los datos de ese usuario.
- [ ] Crear dos veces un usuario con `john.doe@example.com` rechaza la segunda operación.
- [ ] El rechazo por duplicado contiene el mensaje exacto `User with email john.doe@example.com already exists.`.
- [ ] `npm.cmd test -- tests/users/infrastructure/repositories/in-memory.user-repository.test.ts` termina correctamente con tres pruebas superadas.
- [ ] `npm.cmd test` termina correctamente.
- [ ] `npx.cmd tsc --noEmit` termina sin errores.
- [ ] La implementación de esta especificación no modifica ningún archivo de `src/`.

## Decisiones tomadas y descartadas

- **Sí:** probar solamente `create` y `findByEmail`, porque son los métodos implementados.
- **No:** probar los mensajes `Method not implemented.` de los demás métodos, porque fijarían un comportamiento temporal.
- **Sí:** limitar la cobertura a los tres casos esenciales seleccionados.
- **No:** añadir el caso opcional de aislamiento entre instancias.
- **Sí:** validar el mensaje exacto del duplicado, porque se ha elegido como parte del comportamiento observable.
- **No:** modificar código de producción, ya que el objetivo es exclusivamente añadir pruebas al comportamiento existente.

## Qué **no** incluye esta especificación

- Implementación de métodos pendientes del repositorio.
- Cambios en entidades, casos de uso o configuración.
- Cobertura adicional distinta de los tres casos acordados.

Cada uno de esos elementos, si finalmente se necesita, deberá tener su propia especificación.
