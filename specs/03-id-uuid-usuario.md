# SPEC 03 — Identificador UUID para usuarios

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-03
> **Objetivo:** Añadir a `User` un identificador UUID v4 generado nativamente al crear cada usuario, sin incorporar dependencias de terceros.

## Alcance

**Incluye:**

- Modificar `src/users/domain/entities/user.entity.ts`.
- Añadir la propiedad pública `readonly id: string` a `User`.
- Generar el identificador mediante `globalThis.crypto.randomUUID()` dentro de `User.create`.
- Mantener `CreateUserData` sin una propiedad `id`.
- Alinear las llamadas existentes a `User.create` y `RegisterUserUseCase.execute` con la entrada actual basada en `CreateUserData`.
- Añadir pruebas del formato UUID v4 y de la generación de identificadores diferentes.
- Mantener sin cambios `package.json` y `package-lock.json`.

**Fuera del alcance:**

- Aceptar un identificador proporcionado externamente.
- Añadir una factoría para reconstruir usuarios persistidos.
- Implementar o probar `InMemoryUserRepository.findById`.
- Modificar `RegisterUserUseCase` o los repositorios de producción.
- Crear una abstracción para inyectar el generador de identificadores.
- Implementar UUID v7 o un generador UUID propio.
- Modificar la configuración de TypeScript o Vitest.

## Modelo de datos

`CreateUserData` conserva su estructura actual:

```ts
interface CreateUserData {
    name: string;
    email: string;
    role?: UserRole;
}
```

`User` incorpora el identificador generado:

```ts
class User {
    readonly id: string;
    readonly name: string;
    readonly email: string;
    readonly role: UserRole;
}
```

El identificador:

- Es una cadena UUID v4.
- Se genera mediante Web Crypto en cada llamada válida a `User.create`.
- Se asigna a través del constructor privado.
- No forma parte de los datos de entrada.
- Queda protegido por el `Object.freeze` existente.

## Plan de implementación

1. Actualizar las llamadas con argumentos posicionales en `tests/users/domain/entities/user.entity.test.ts`, `tests/users/application/use-cases/register-user.use-case.test.ts` y `tests/users/infrastructure/repositories/in-memory.user-repository.test.ts` para utilizar objetos `CreateUserData`, conservando sus escenarios y expectativas actuales.
2. Modificar `src/users/domain/entities/user.entity.ts` para añadir `User.id`, incluirlo en el constructor privado y asignar durante `User.create` el resultado de `globalThis.crypto.randomUUID()`.
3. Añadir a `tests/users/domain/entities/user.entity.test.ts` una prueba que valide el formato UUID v4 y otra que compruebe que dos usuarios creados reciben identificadores diferentes.

## Criterios de aceptación

- [x] Todo usuario creado correctamente tiene una propiedad `id` de tipo `string`.
- [x] El identificador coincide con el formato UUID v4 `8-4-4-4-12`, con la versión `4` y una variante `8`, `9`, `a` o `b`.
- [x] Dos usuarios creados mediante dos llamadas a `User.create` reciben identificadores diferentes.
- [x] El identificador se genera mediante `globalThis.crypto.randomUUID()`.
- [x] `CreateUserData` no contiene una propiedad `id`.
- [x] No se añade ninguna factoría de reconstrucción ni se acepta un ID externo.
- [x] Las tres suites existentes utilizan la entrada basada en objetos sin cambiar sus escenarios originales.
- [x] `InMemoryUserRepository.findById` permanece sin implementar.
- [x] `package.json` y `package-lock.json` no se modifican.
- [x] `npm.cmd test -- tests/users/domain/entities/user.entity.test.ts` termina correctamente.
- [x] `npm.cmd test` termina correctamente.
- [x] `npx.cmd tsc --noEmit` termina sin errores.

## Decisiones tomadas y descartadas

- **Sí:** utilizar `globalThis.crypto.randomUUID()`, porque Node.js 24 proporciona Web Crypto nativamente y genera UUID v4 criptográficamente aleatorios.
- **No:** importar `randomUUID` desde `node:crypto`, porque la API global evita acoplar explícitamente la entidad al módulo de Node.
- **No:** añadir una biblioteca UUID, porque el runtime ya proporciona toda la funcionalidad necesaria.
- **Sí:** generar siempre el identificador dentro de `User.create`, porque esta factoría representa la creación de un usuario nuevo.
- **No:** aceptar un `id` opcional en `CreateUserData`, porque mezclaría creación y reconstrucción desde persistencia.
- **No:** inyectar un generador de identificadores, porque ampliaría innecesariamente el alcance y la composición actual.
- **No:** implementar `findById`, porque el objetivo se limita al identificador de la entidad.
- **Sí:** probar el formato y la diferencia entre identificadores sin simular valores concretos.
- **Sí:** alinear las tres suites con la API actual para permitir la validación completa del proyecto.

## Qué **no** incluye esta especificación

- Reconstrucción de usuarios persistidos.
- Persistencia o búsqueda por identificador.
- UUID v7 o identificadores secuenciales.
- Generadores inyectables.
- Cambios en casos de uso o repositorios de producción.
- Nuevas dependencias o cambios de configuración.

Cada uno de esos elementos, si finalmente se necesita, deberá tener su propia especificación.
