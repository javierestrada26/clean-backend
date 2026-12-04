import { Router } from "express";
import { createExpressApp } from "./server/presentation/config/express.config.ts";
import { createPublicRoutes } from "./server/presentation/routes/public.routes.ts";
import { InMemoryUserRepository } from "./users/infrastructure/repositories/in-memory.user-repository.ts";
import { RegisterUserUseCase } from "./users/application/use-cases/register-user.use-case.ts";
import { RegisterUserController } from "./users/presentation/controllers/register-user.controller.ts";
import { createUsersRouter } from "./users/presentation/routes/user.routes.ts";
import { FindUserByEmailUseCase } from "./users/application/use-cases/find-user-by-email.use-case.ts";
import { FindUserByEmailController } from "./users/presentation/controllers/find-user-by-email.controller.ts";
import { InMemoryPaymentRepository } from "./payments/infrastructure/repositories/in-memory.payment-repository.ts";
import { CreatePaymentUseCase } from "./payments/application/use-cases/create-payment.use-case.ts";
import { FindPaymentByIdUseCase } from "./payments/application/use-cases/find-payment-by-id.use-case.ts";
import { FindPaymentByReferenceUseCase } from "./payments/application/use-cases/find-payment-by-reference.use-case.ts";
import { CreatePaymentController } from "./payments/presentation/controllers/create-payment.controller.ts";
import { FindPaymentByIdController } from "./payments/presentation/controllers/find-payment-by-id.controller.ts";
import { FindPaymentByReferenceController } from "./payments/presentation/controllers/find-payment-by-reference.controller.ts";
import { createPaymentsRouter } from "./payments/presentation/routes/payment.routes.ts";

export function createApp(){

    //repositorys
    const userRepository = new InMemoryUserRepository(); //TODO: implement user repository
    const paymentRepository = new InMemoryPaymentRepository();
    
    //uses cases
    const registerUserUseCase = new RegisterUserUseCase(userRepository); //TODO: implement register user use case
    const findUserByEmailUseCase = new FindUserByEmailUseCase(userRepository); 
    const createPaymentUseCase = new CreatePaymentUseCase(paymentRepository);
    const findPaymentByIdUseCase = new FindPaymentByIdUseCase(paymentRepository);
    const findPaymentByReferenceUseCase = new FindPaymentByReferenceUseCase(paymentRepository);
    //controllers
    const registerUserController = new RegisterUserController(registerUserUseCase); //TODO: implement register user controller
    const findUserByEmailController = new FindUserByEmailController(findUserByEmailUseCase); //TODO: implement find user by email controller
    const createPaymentController = new CreatePaymentController(createPaymentUseCase);
    const findPaymentByIdController = new FindPaymentByIdController(findPaymentByIdUseCase);
    const findPaymentByReferenceController = new FindPaymentByReferenceController(findPaymentByReferenceUseCase);
    const router = Router();

    router.use("/", createPublicRoutes());
    router.use("/users", createUsersRouter(registerUserController, findUserByEmailController)); //TODO: implement users router
    router.use("/payments", createPaymentsRouter(createPaymentController, findPaymentByIdController, findPaymentByReferenceController));


    return createExpressApp(router);
}