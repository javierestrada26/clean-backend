//Caso de uso de aplicación: recupera todos los productos disponibles en el sistema.
//Delega la consulta en el puerto definido en el dominio, sin conocer los detalles de almacenamiento.


import { Product } from "../../domain/entities/product.entity.ts";
import type { ProductRepository } from "../../domain/repositories/product.repository.ts";



export class ListProductsUseCase {

    private readonly repository: ProductRepository;

    constructor(repository: ProductRepository) {
        this.repository = repository;
    }

    async execute(): Promise<Product[]> {
        return this.repository.findAll();
    }
}
