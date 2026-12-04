//Caso de uso de aplicación: elimina un producto existente por su identificador.
//Lanza un error de dominio cuando el producto no existe.


import { NotFoundError } from "../../../shared/domain/errors/domain.errors.ts";
import type { ProductRepository } from "../../domain/repositories/product.repository.ts";



export class DeleteProductUseCase {

    private readonly repository: ProductRepository;

    constructor(repository: ProductRepository) {
        this.repository = repository;
    }

    async execute(id: string): Promise<void> {

        const deleted = await this.repository.delete(id);

        if (!deleted) {
            throw new NotFoundError(`Product with id ${id} not found`);
        }
    }
}
