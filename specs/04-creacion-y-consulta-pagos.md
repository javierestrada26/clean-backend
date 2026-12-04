# SPEC 04 — Creación y consulta de pagos

> **Estado:** Implementado
> **Depende de:** Ninguna
> **Fecha:** 2026-12-03
> **Objetivo:** Completar la entidad `Payment` e implementar la creación y la lectura de pagos por identificador o referencia, con persistencia en memoria y endpoints HTTP que replican la arquitectura de `users`.

## Alcance

**Incluye:**

- Completar `src/payments/domain/entities/payment.entity.ts`.
- Corregir el nombre `costumerId` a `customerId`.
- Definir `PaymentStatus` con los valores `pending`, `completed` y `failed`.
- Crear `CreatePaymentData` con `reference`, `amount` y `customerId`.
- Generar el identificador como UUID v4 y asignar la misma fecha a `createdAt` y `updatedAt`.
- Iniciar todo pago con estado `pending`.
- Validar que `amount` sea finito y mayor que cero.
- Validar que `reference` y `customerId` no queden vacíos tras aplicar `trim`.
- Mantener la referencia única y sensible a mayúsculas.
- Crear el contrato `PaymentRepository` en el dominio.
- Crear `InMemoryPaymentRepository` en infraestructura, indexando por `id` y por `reference`.
- Crear los casos de uso de creación, búsqueda por identificador y búsqueda por referencia.
- Crear el esquema Zod de creación.
- Crear los controladores de creación y consulta.
- Crear las rutas HTTP de pagos.
- Conectar el módulo de pagos en `src/app.composition.ts`.
- Añadir pruebas de entidad, casos de uso, repositorio y endpoints HTTP.
- Crear los `README.md` de las capas y subcarpetas de `payments`, con el mismo estilo que los de `users`.
- Actualizar `AGENTS.md` para reflejar el nuevo módulo `src/payments`.

**Fuera del alcance:**

- Listar todos los pagos.
- Actualizar o eliminar pagos.
- Cambiar el estado de un pago (`pending`, `completed`, `failed`).
- Persistir en base de datos.
- Verificar que el `customerId` corresponde a un usuario existente.
- Integrar un proveedor externo de pagos.
- Añadir paginación, filtros u ordenación.
- Aceptar `id`, `status`, `createdAt` o `updatedAt` como datos de entrada.

## Modelo de datos

```ts
type PaymentStatus = "pending" | "completed" | "failed";

interface CreatePaymentData {
    reference: string;
    amount: number;
    customerId: string;
}

class Payment {
    readonly id: string;
    readonly reference: string;
    readonly amount: number;
    readonly status: PaymentStatus;
    readonly createdAt: Date;
    readonly updatedAt: Date;
    readonly customerId: string;
}
```

`Payment.create` genera `id`, `status`, `createdAt` y `updatedAt`; estos campos no forman parte de la entrada.

El contrato del dominio queda así:

```ts
interface PaymentRepository {
    create(payment: Payment): Promise<void>;
    findById(id: string): Promise<Payment | null>;
    findByReference(reference: string): Promise<Payment | null>;
}
```

Los endpoints HTTP son:

| Método | Ruta                             | Resultado                                  |
| ------ | -------------------------------- | ------------------------------------------ |
| POST   | `/payments`                      | Crea un pago y devuelve `201`.             |
| GET    | `/payments/reference/:reference` | Devuelve el pago con esa referencia o `404`. |
| GET    | `/payments/:id`                  | Devuelve el pago con ese identificador o `404`. |

La ruta `GET /payments/reference/:reference` debe declararse antes que `GET /payments/:id` para evitar que `reference` se interprete como un identificador.

## Plan de implementación

1. Completar `src/payments/domain/entities/payment.entity.ts` y crear `tests/payments/domain/entities/payment.entity.test.ts`.
2. Crear `src/payments/domain/repositories/payment.repository.ts` y `src/payments/infrastructure/repositories/in-memory.payment-repository.ts`, junto con `tests/payments/infrastructure/repositories/in-memory.payment-repository.test.ts`.
3. Crear `src/payments/application/use-cases/create-payment.use-case.ts` y `tests/payments/application/use-cases/create-payment.use-case.test.ts`.
4. Crear `src/payments/application/use-cases/find-payment-by-id.use-case.ts` y `tests/payments/application/use-cases/find-payment-by-id.use-case.test.ts`.
5. Crear `src/payments/application/use-cases/find-payment-by-reference.use-case.ts` y `tests/payments/application/use-cases/find-payment-by-reference.use-case.test.ts`.
6. Crear `src/payments/presentation/schemas/create-payment.schema.ts` y los controladores de creación y consulta.
7. Crear `src/payments/presentation/routes/payment.routes.ts` y conectarlo en `src/app.composition.ts`.
8. Crear `tests/payments/presentation/routes/payment.routes.test.ts` usando el servidor Express y `fetch` nativo.
9. Crear los `README.md` de las capas y subcarpetas de `payments`.
10. Actualizar `AGENTS.md` y ejecutar `npm.cmd test` y `npx.cmd tsc --noEmit`.

## Criterios de aceptación

- [x] `Payment.create` acepta únicamente `CreatePaymentData`.
- [x] `Payment.create` devuelve una instancia congelada con los siete campos definidos.
- [x] `Payment.create` rechaza `reference` o `customerId` vacíos tras `trim`.
- [x] `Payment.create` rechaza `amount` no finito o menor o igual que cero.
- [x] `Payment.create` genera un identificador con formato UUID v4.
- [x] `createdAt` y `updatedAt` comparten la misma instancia de `Date`.
- [x] Todo pago creado empieza con estado `pending`.
- [x] `PaymentStatus` admite `pending`, `completed` y `failed`.
- [x] `InMemoryPaymentRepository` crea y recupera pagos por `id` y por `reference`.
- [x] `InMemoryPaymentRepository` rechaza crear dos pagos con la misma referencia.
- [x] `CreatePaymentUseCase` devuelve el pago creado y rechaza referencias duplicadas con `ConflictError`.
- [x] `FindPaymentByIdUseCase` devuelve el pago o lanza `NotFoundError`.
- [x] `FindPaymentByReferenceUseCase` devuelve el pago o lanza `NotFoundError`.
- [x] `createPaymentSchema` valida `reference`, `amount` y `customerId`.
- [x] `POST /payments` devuelve `201` con el pago creado.
- [x] `GET /payments/reference/:reference` devuelve `200` o `404`.
- [x] `GET /payments/:id` devuelve `200` o `404`.
- [x] La ruta de referencia está declarada antes que la ruta de identificador.
- [x] Las pruebas HTTP cubren los códigos `201`, `200`, `400`, `404` y `409`.
- [x] Los `README.md` de `payments` existen y siguen el estilo de los de `users`.
- [x] `AGENTS.md` menciona `src/payments`.
- [x] `npm.cmd test` termina correctamente.
- [x] `npx.cmd tsc --noEmit` termina sin errores.

## Decisiones tomadas y descartadas

- **Sí:** corregir `costumerId` a `customerId`, porque la grafía inglesa habitual es `customerId`.
- **Sí:** usar `pending`, `completed` y `failed`, porque cubren el ciclo de vida mínimo de un pago sin añadir estados inventados.
- **Sí:** generar el identificador con `globalThis.crypto.randomUUID()`, porque Node.js 24 lo ofrece de forma nativa y ya es el patrón de `User`.
- **Sí:** asignar la misma instancia de `Date` a `createdAt` y `updatedAt`, porque el pago se crea una sola vez y aún no tiene actualizaciones.
- **Sí:** iniciar siempre en `pending`, porque los cambios de estado quedan fuera de esta especificación.
- **Sí:** mantener la referencia única y sensible a mayúsculas, porque la lectura por referencia debe ser determinista.
- **Sí:** recortar espacios de `reference` y `customerId`, porque evita datos con huecos accidentales.
- **Sí:** exigir `amount` finito y mayor que cero, porque un pago de importe cero o negativo no tiene sentido en el dominio.
- **Sí:** usar un repositorio en memoria indexado por `id` y por `reference`, porque las dos lecturas deben ser directas.
- **Sí:** declarar `GET /payments/reference/:reference` antes que `GET /payments/:id`, porque evita la colisión de rutas.
- **Sí:** probar los endpoints con `fetch` nativo, porque no añade dependencias y valida la vertical completa.
- **Sí:** crear los `README.md` de `payments`, porque el proyecto documenta cada capa de esta forma.
- **No:** aceptar `id`, `status`, `createdAt` o `updatedAt` como entrada, porque mezclaría creación y reconstrucción.
- **No:** listar pagos, porque no se solicitó.
- **No:** actualizar ni eliminar pagos, porque esta especificación cubre únicamente creación y lectura.
- **No:** cambiar el estado de un pago, porque merece su propia especificación.
- **No:** verificar que el cliente exista, porque el dominio de pagos no debe depender del módulo de usuarios.
- **No:** usar base de datos, porque la persistencia actual del proyecto también es en memoria.
- **No:** integrar un proveedor externo de pagos, porque está fuera del alcance actual.

## Riesgos

| Riesgo                                      | Mitigación                                                            |
| ------------------------------------------- | --------------------------------------------------------------------- |
| Conflicto entre `/payments/reference/:...` y `/payments/:id` | Declarar primero la ruta de referencia.                                |
| Pérdida de datos al reiniciar el proceso    | Aceptado por ahora; la persistencia en memoria es la existente.       |

## Qué **no** incluye esta especificación

- Listado de pagos.
- Actualización o eliminación de pagos.
- Transiciones de estado.
- Persistencia en base de datos.
- Validación de clientes existentes.
- Integración con pasarelas de pago.
- Paginación, filtros u ordenación.
- Aceptar identificadores o fechas como datos de entrada.

Cada uno de esos elementos, si finalmente se necesita, deberá tener su propia especificación.
