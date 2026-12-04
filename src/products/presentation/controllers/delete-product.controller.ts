import type { DeleteProductUseCase } from "../../application/use-cases/delete-product.use-case.ts";


export class DeleteProductController {

    private readonly deleteProductUseCase: DeleteProductUseCase;

    constructor(deleteProductUseCase: DeleteProductUseCase) {
        this.deleteProductUseCase = deleteProductUseCase;
    }

    async handle(id: string) {
        await this.deleteProductUseCase.execute(id);
    }
}
