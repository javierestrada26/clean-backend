import type { UpdateProductUseCase } from "../../application/use-cases/update-product.use-case.ts";
import type { UpdateProductInput } from "../schemas/update-product.schema.ts";


export class UpdateProductController {

    private readonly updateProductUseCase: UpdateProductUseCase;

    constructor(updateProductUseCase: UpdateProductUseCase) {
        this.updateProductUseCase = updateProductUseCase;
    }

    async handle(id: string, input: UpdateProductInput) {
        return this.updateProductUseCase.execute(id, input);
    }
}
