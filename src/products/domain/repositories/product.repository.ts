//Contrato del dominio: define cómo crear, listar, buscar, actualizar y eliminar productos en el repositorio de datos.
//Invierte la dependencia hacia una abstracción, permitiendo que la implementación concreta del repositorio pueda variar sin afectar al dominio.
//Sin él, el dominio estaría acoplado a una implementación específica de almacenamiento de datos, lo que dificultaría la prueba y el mantenimiento del código.

import { Product } from "../entities/product.entity.ts";

export interface ProductRepository {
    create(product: Product): Promise<void>;
    findAll(): Promise<Product[]>;
    findById(id: string): Promise<Product | null>;
    update(product: Product): Promise<void>;
    delete(id: string): Promise<boolean>;
}
