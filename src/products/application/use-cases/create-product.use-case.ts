//Caso de uso de aplicación: crea un nuevo producto en el sistema.
//Construye una entidad válida a partir de los datos de entrada y la persiste a través del puerto definido en el dominio.


import { Product, type CreateProductData } from "../../domain/entities/product.entity.ts";
import type { ProductRepository } from "../../domain/repositories/product.repository.ts";



export class CreateProductUseCase {

    private readonly repository: ProductRepository;

    constructor(repository: ProductRepository) {
        this.repository = repository;
    }

    async execute(input: CreateProductData): Promise<Product> {

        const product = Product.create(input);
        await this.repository.create(product);

        return product;
    }
}
