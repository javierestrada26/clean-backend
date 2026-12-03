import { Router } from "express";
import { createExpressApp } from "./server/presentation/config/express.config.ts";
import { createPublicRoutes } from "./server/presentation/routes/public.routes.ts";
import { InMemoryUserRepository } from "./users/infrastructure/repositories/in-memory.user-repository.ts";
import { RegisterUserUseCase } from "./users/application/use-cases/register-user.use-case.ts";
import { RegisterUserController } from "./users/presentation/controllers/register-user.controller.ts";
import { createUsersRouter } from "./users/presentation/routes/user.routes.ts";

export function createApp(){

    //repositorys
    const userRepository = new InMemoryUserRepository(); //TODO: implement user repository
    
    //uses cases
    const registerUserUseCase = new RegisterUserUseCase(userRepository); //TODO: implement register user use case

    //controllers
    const registerUserController = new RegisterUserController(registerUserUseCase); //TODO: implement register user controller

    const router = Router();

    router.use("/", createPublicRoutes());
    router.use("/users", createUsersRouter(registerUserController)); //TODO: implement users router
    //Todo: /payments


    return createExpressApp(router);
}