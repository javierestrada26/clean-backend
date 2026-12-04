//Raíz de composición del módulo de pagos: instancia el repositorio SQLite, los casos de uso, los controladores y el router de la feature.
//No es parte del dominio: cruza las capas de la feature para ensamblarla y expone el contrato { router, close }, donde close cierra únicamente la conexión SQLite de este módulo.

import { SqlitePaymentRepository } from "./infrastructure/repositories/sqlite.payment-repository.ts";
import { CreatePaymentUseCase } from "./application/use-cases/create-payment.use-case.ts";
import { FindPaymentByIdUseCase } from "./application/use-cases/find-payment-by-id.use-case.ts";
import { FindPaymentByReferenceUseCase } from "./application/use-cases/find-payment-by-reference.use-case.ts";
import { CreatePaymentController } from "./presentation/controllers/create-payment.controller.ts";
import { FindPaymentByIdController } from "./presentation/controllers/find-payment-by-id.controller.ts";
import { FindPaymentByReferenceController } from "./presentation/controllers/find-payment-by-reference.controller.ts";
import { createPaymentsRouter } from "./presentation/routes/payment.routes.ts";

export function createPaymentsModule() {

    //repositorys
    const paymentRepository = new SqlitePaymentRepository(); //Conexión SQLite independiente sobre la ruta compartida: DATABASE_PATH o "data/clean-backend.sqlite" por defecto.

    //uses cases
    const createPaymentUseCase = new CreatePaymentUseCase(paymentRepository);
    const findPaymentByIdUseCase = new FindPaymentByIdUseCase(paymentRepository);
    const findPaymentByReferenceUseCase = new FindPaymentByReferenceUseCase(paymentRepository);

    //controllers
    const createPaymentController = new CreatePaymentController(createPaymentUseCase);
    const findPaymentByIdController = new FindPaymentByIdController(findPaymentByIdUseCase);
    const findPaymentByReferenceController = new FindPaymentByReferenceController(findPaymentByReferenceUseCase);

    const router = createPaymentsRouter(createPaymentController, findPaymentByIdController, findPaymentByReferenceController);

    return {
        router,
        close(): void {
            paymentRepository.close();
        }
    };
}
