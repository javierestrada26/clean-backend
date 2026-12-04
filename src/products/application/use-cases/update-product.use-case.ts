//Caso de uso de aplicación: actualiza parcialmente un producto existente.
//Aplica los cambios sobre la entidad del dominio, conservando los campos no recibidos, y persiste el resultado a través del puerto.


import { NotFoundError } from "../../../shared/domain/errors/domain.errors.ts";
import { Product, type UpdateProductData } from "../../domain/entities/product.entity.ts";
import type { ProductRepository } from "../../domain/repositories/product.repository.ts";



export class UpdateProductUseCase {

    private readonly repository: ProductRepository;

    constructor(repository: ProductRepository) {
        this.repository = repository;
    }

    async execute(id: string, input: UpdateProductData): Promise<Product> {

        const existingProduct = await this.repository.findById(id);

        if (!existingProduct) {
            throw new NotFoundError(`Product with id ${id} not found`);
        }

        const updatedProduct = existingProduct.update(input);
        await this.repository.update(updatedProduct);

        return updatedProduct;
    }
}
