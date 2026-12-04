//Raíz de composición del módulo de productos: instancia el repositorio SQLite, los casos de uso, los controladores y el router de la feature.
//No es parte del dominio: cruza las capas de la feature para ensamblarla y expone el contrato { router, close }, donde close cierra únicamente la conexión SQLite de este módulo.

import { SqliteProductRepository } from "./infrastructure/repositories/sqlite.product-repository.ts";
import { CreateProductUseCase } from "./application/use-cases/create-product.use-case.ts";
import { ListProductsUseCase } from "./application/use-cases/list-products.use-case.ts";
import { FindProductByIdUseCase } from "./application/use-cases/find-product-by-id.use-case.ts";
import { UpdateProductUseCase } from "./application/use-cases/update-product.use-case.ts";
import { DeleteProductUseCase } from "./application/use-cases/delete-product.use-case.ts";
import { CreateProductController } from "./presentation/controllers/create-product.controller.ts";
import { ListProductsController } from "./presentation/controllers/list-products.controller.ts";
import { FindProductByIdController } from "./presentation/controllers/find-product-by-id.controller.ts";
import { UpdateProductController } from "./presentation/controllers/update-product.controller.ts";
import { DeleteProductController } from "./presentation/controllers/delete-product.controller.ts";
import { createProductsRouter } from "./presentation/routes/product.routes.ts";

export function createProductsModule() {

    //repositorys
    const productRepository = new SqliteProductRepository(); //Conexión SQLite independiente sobre la ruta compartida: DATABASE_PATH o "data/clean-backend.sqlite" por defecto.

    //uses cases
    const createProductUseCase = new CreateProductUseCase(productRepository);
    const listProductsUseCase = new ListProductsUseCase(productRepository);
    const findProductByIdUseCase = new FindProductByIdUseCase(productRepository);
    const updateProductUseCase = new UpdateProductUseCase(productRepository);
    const deleteProductUseCase = new DeleteProductUseCase(productRepository);

    //controllers
    const createProductController = new CreateProductController(createProductUseCase);
    const listProductsController = new ListProductsController(listProductsUseCase);
    const findProductByIdController = new FindProductByIdController(findProductByIdUseCase);
    const updateProductController = new UpdateProductController(updateProductUseCase);
    const deleteProductController = new DeleteProductController(deleteProductUseCase);

    const router = createProductsRouter(createProductController, listProductsController, findProductByIdController, updateProductController, deleteProductController);

    return {
        router,
        close(): void {
            productRepository.close();
        }
    };
}
