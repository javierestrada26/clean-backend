//Raíz de composición del módulo de usuarios: instancia el repositorio SQLite, los casos de uso, los controladores y el router de la feature.
//No es parte del dominio: cruza las capas de la feature para ensamblarla y expone el contrato { router, close }, donde close cierra únicamente la conexión SQLite de este módulo.

import { SqliteUserRepository } from "./infrastructure/repositories/sqlite.user-repository.ts";
import { RegisterUserUseCase } from "./application/use-cases/register-user.use-case.ts";
import { FindUserByEmailUseCase } from "./application/use-cases/find-user-by-email.use-case.ts";
import { RegisterUserController } from "./presentation/controllers/register-user.controller.ts";
import { FindUserByEmailController } from "./presentation/controllers/find-user-by-email.controller.ts";
import { createUsersRouter } from "./presentation/routes/user.routes.ts";

export function createUsersModule() {

    //repositorys
    const userRepository = new SqliteUserRepository(); //Conexión SQLite independiente sobre la ruta compartida: DATABASE_PATH o "data/clean-backend.sqlite" por defecto.

    //uses cases
    const registerUserUseCase = new RegisterUserUseCase(userRepository);
    const findUserByEmailUseCase = new FindUserByEmailUseCase(userRepository);

    //controllers
    const registerUserController = new RegisterUserController(registerUserUseCase);
    const findUserByEmailController = new FindUserByEmailController(findUserByEmailUseCase);

    const router = createUsersRouter(registerUserController, findUserByEmailController);

    return {
        router,
        close(): void {
            userRepository.close();
        }
    };
}
