import { Router } from "express";
import { createExpressApp } from "./server/presentation/config/express.config.ts";
import { createPublicRoutes } from "./server/presentation/routes/public.routes.ts";
import { InMemoryUserRepository } from "./users/infrastructure/repositories/in-memory.user-repository.ts";
import { RegisterUserUseCase } from "./users/application/use-cases/register-user.use-case.ts";
import { RegisterUserController } from "./users/presentation/controllers/register-user.controller.ts";
import { createUsersRouter } from "./users/presentation/routes/user.routes.ts";
import { FindUserByEmailUseCase } from "./users/application/use-cases/find-user-by-email.use-case.ts";
import { FindUserByEmailController } from "./users/presentation/controllers/find-user-by-email.controller.ts";

export function createApp(){

    //repositorys
    const userRepository = new InMemoryUserRepository(); //TODO: implement user repository
    
    //uses cases
    const registerUserUseCase = new RegisterUserUseCase(userRepository); //TODO: implement register user use case
    const findUserByEmailUseCase = new FindUserByEmailUseCase(userRepository); 
    //controllers
    const registerUserController = new RegisterUserController(registerUserUseCase); //TODO: implement register user controller
    const findUserByEmailController = new FindUserByEmailController(findUserByEmailUseCase); //TODO: implement find user by email controller
    const router = Router();

    router.use("/", createPublicRoutes());
    router.use("/users", createUsersRouter(registerUserController, findUserByEmailController)); //TODO: implement users router
    //Todo: /payments


    return createExpressApp(router);
}