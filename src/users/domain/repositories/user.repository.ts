//Contrato del dominio: define como buscar, crear, actualizar y eliminar usuarios en el repositorio de datos.
//Invierte la dependencia  hacia una abstracción, permitiendo que la implementación concreta del repositorio pueda variar sin afectar al dominio.
//Sin el, el dominio estaría acoplado a una implementación específica de almacenamiento de datos, lo que dificultaría la prueba y el mantenimiento del código.

import { User } from "../entities/user.entity.ts";

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(user: User): Promise<void>;
  update(user: User): Promise<void>;
  delete(id: string): Promise<void>;
}