//Caso de uso de aplicación: busca un producto por su identificador.
//Devuelve el producto encontrado o un error de dominio si no existe.
//Utiliza el repositorio de productos para interactuar con la capa de persistencia, siguiendo el principio de inversión de dependencias.


import { NotFoundError } from "../../../shared/domain/errors/domain.errors.ts";
import { Product } from "../../domain/entities/product.entity.ts";
import type { ProductRepository } from "../../domain/repositories/product.repository.ts";



export class FindProductByIdUseCase {

    private readonly repository: ProductRepository;

    constructor(repository: ProductRepository) {
        this.repository = repository;
    }

    async execute(id: string): Promise<Product> {

        const product = await this.repository.findById(id);

        if (!product) {
            throw new NotFoundError(`Product with id ${id} not found`);
        }

        return product;
    }
}
