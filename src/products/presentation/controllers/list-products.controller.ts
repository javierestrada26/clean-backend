import type { ListProductsUseCase } from "../../application/use-cases/list-products.use-case.ts";


export class ListProductsController {

    private readonly listProductsUseCase: ListProductsUseCase;

    constructor(listProductsUseCase: ListProductsUseCase) {
        this.listProductsUseCase = listProductsUseCase;
    }

    async handle() {
        return this.listProductsUseCase.execute();
    }
}
