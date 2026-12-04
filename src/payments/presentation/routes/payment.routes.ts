import { json, Router } from "express";
import { requireJson } from "../../../server/presentation/http/require-json.ts";
import { validateBody } from "../../../server/presentation/http/validate-body.ts";
import { createPaymentSchema } from "../schemas/create-payment.schema.ts";
import type { CreatePaymentController } from "../controllers/create-payment.controller.ts";
import type { FindPaymentByIdController } from "../controllers/find-payment-by-id.controller.ts";
import type { FindPaymentByReferenceController } from "../controllers/find-payment-by-reference.controller.ts";



export function createPaymentsRouter(
    createPaymentController: CreatePaymentController,
    findPaymentByIdController: FindPaymentByIdController,
    findPaymentByReferenceController: FindPaymentByReferenceController
) {

    const router = Router();

    router.post("/",
        requireJson,
        json({limit:'64kb'}),
        validateBody(createPaymentSchema),
        async (request, response) => {
            const body = request.body;

            const payment = await createPaymentController.handle(body);
            response.status(201).json(payment);
        });


    //La ruta de referencia se declara antes que la ruta de identificador
    //para que "reference" no se interprete como un identificador.
    router.get("/reference/:reference", async (request, response) => {
        const reference = request.params.reference;
        const payment = await findPaymentByReferenceController.handle(reference);
        response.status(200).json(payment);
    });


    router.get("/:id", async (request, response) => {
        const id = request.params.id;
        const payment = await findPaymentByIdController.handle(id);
        response.status(200).json(payment);
    });


    router.all("/", (_request, response) => {
        response.set("Allow", "POST");
        response.status(405).json({ error: "Method not allowed" });
    });


    return router;
}
