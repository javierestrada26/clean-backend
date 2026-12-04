import { Router } from "express";
import { createExpressApp } from "./server/presentation/config/express.config.ts";
import { createPublicRoutes } from "./server/presentation/routes/public.routes.ts";
import { SqliteUserRepository } from "./users/infrastructure/repositories/sqlite.user-repository.ts";
import { RegisterUserUseCase } from "./users/application/use-cases/register-user.use-case.ts";
import { RegisterUserController } from "./users/presentation/controllers/register-user.controller.ts";
import { createUsersRouter } from "./users/presentation/routes/user.routes.ts";
import { FindUserByEmailUseCase } from "./users/application/use-cases/find-user-by-email.use-case.ts";
import { FindUserByEmailController } from "./users/presentation/controllers/find-user-by-email.controller.ts";
import { SqlitePaymentRepository } from "./payments/infrastructure/repositories/sqlite.payment-repository.ts";
import { CreatePaymentUseCase } from "./payments/application/use-cases/create-payment.use-case.ts";
import { FindPaymentByIdUseCase } from "./payments/application/use-cases/find-payment-by-id.use-case.ts";
import { FindPaymentByReferenceUseCase } from "./payments/application/use-cases/find-payment-by-reference.use-case.ts";
import { CreatePaymentController } from "./payments/presentation/controllers/create-payment.controller.ts";
import { FindPaymentByIdController } from "./payments/presentation/controllers/find-payment-by-id.controller.ts";
import { FindPaymentByReferenceController } from "./payments/presentation/controllers/find-payment-by-reference.controller.ts";
import { createPaymentsRouter } from "./payments/presentation/routes/payment.routes.ts";
import { SqliteProductRepository } from "./products/infrastructure/repositories/sqlite.product-repository.ts";
import { CreateProductUseCase } from "./products/application/use-cases/create-product.use-case.ts";
import { ListProductsUseCase } from "./products/application/use-cases/list-products.use-case.ts";
import { FindProductByIdUseCase } from "./products/application/use-cases/find-product-by-id.use-case.ts";
import { UpdateProductUseCase } from "./products/application/use-cases/update-product.use-case.ts";
import { DeleteProductUseCase } from "./products/application/use-cases/delete-product.use-case.ts";
import { CreateProductController } from "./products/presentation/controllers/create-product.controller.ts";
import { ListProductsController } from "./products/presentation/controllers/list-products.controller.ts";
import { FindProductByIdController } from "./products/presentation/controllers/find-product-by-id.controller.ts";
import { UpdateProductController } from "./products/presentation/controllers/update-product.controller.ts";
import { DeleteProductController } from "./products/presentation/controllers/delete-product.controller.ts";
import { createProductsRouter } from "./products/presentation/routes/product.routes.ts";

export function createApp(){

    //repositorys
    const userRepository = new SqliteUserRepository(); //Ruta compartida: DATABASE_PATH o "data/clean-backend.sqlite" por defecto.
    const paymentRepository = new SqlitePaymentRepository(); //Conexión independiente sobre el mismo archivo.
    const productRepository = new SqliteProductRepository(); //Conexión independiente sobre el mismo archivo.

    //Registra el cierre de las conexiones SQLite al terminar el proceso.
    process.once("exit", () => {
        userRepository.close();
        paymentRepository.close();
        productRepository.close();
    });

    //uses cases
    const registerUserUseCase = new RegisterUserUseCase(userRepository); //TODO: implement register user use case
    const findUserByEmailUseCase = new FindUserByEmailUseCase(userRepository); 
    const createPaymentUseCase = new CreatePaymentUseCase(paymentRepository);
    const findPaymentByIdUseCase = new FindPaymentByIdUseCase(paymentRepository);
    const findPaymentByReferenceUseCase = new FindPaymentByReferenceUseCase(paymentRepository);
    const createProductUseCase = new CreateProductUseCase(productRepository);
    const listProductsUseCase = new ListProductsUseCase(productRepository);
    const findProductByIdUseCase = new FindProductByIdUseCase(productRepository);
    const updateProductUseCase = new UpdateProductUseCase(productRepository);
    const deleteProductUseCase = new DeleteProductUseCase(productRepository);
    //controllers
    const registerUserController = new RegisterUserController(registerUserUseCase); //TODO: implement register user controller
    const findUserByEmailController = new FindUserByEmailController(findUserByEmailUseCase); //TODO: implement find user by email controller
    const createPaymentController = new CreatePaymentController(createPaymentUseCase);
    const findPaymentByIdController = new FindPaymentByIdController(findPaymentByIdUseCase);
    const findPaymentByReferenceController = new FindPaymentByReferenceController(findPaymentByReferenceUseCase);
    const createProductController = new CreateProductController(createProductUseCase);
    const listProductsController = new ListProductsController(listProductsUseCase);
    const findProductByIdController = new FindProductByIdController(findProductByIdUseCase);
    const updateProductController = new UpdateProductController(updateProductUseCase);
    const deleteProductController = new DeleteProductController(deleteProductUseCase);
    const router = Router();

    router.use("/", createPublicRoutes());
    router.use("/users", createUsersRouter(registerUserController, findUserByEmailController)); //TODO: implement users router
    router.use("/payments", createPaymentsRouter(createPaymentController, findPaymentByIdController, findPaymentByReferenceController));
    router.use("/products", createProductsRouter(createProductController, listProductsController, findProductByIdController, updateProductController, deleteProductController));


    return createExpressApp(router);
}