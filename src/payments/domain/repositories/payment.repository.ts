//Contrato del dominio: define cómo crear y buscar pagos en el repositorio de datos.
//Invierte la dependencia hacia una abstracción, permitiendo que la implementación concreta del repositorio pueda variar sin afectar al dominio.
//Sin él, el dominio estaría acoplado a una implementación específica de almacenamiento de datos, lo que dificultaría la prueba y el mantenimiento del código.

import { Payment } from "../entities/payment.entity.ts";

export interface PaymentRepository {
  create(payment: Payment): Promise<void>;
  findById(id: string): Promise<Payment | null>;
  findByReference(reference: string): Promise<Payment | null>;
}
