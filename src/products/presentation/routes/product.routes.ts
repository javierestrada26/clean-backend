import { json, Router } from "express";
import { requireJson } from "../../../server/presentation/http/require-json.ts";
import { validateBody } from "../../../server/presentation/http/validate-body.ts";
import { createProductSchema } from "../schemas/create-product.schema.ts";
import { updateProductSchema } from "../schemas/update-product.schema.ts";
import type { CreateProductController } from "../controllers/create-product.controller.ts";
import type { ListProductsController } from "../controllers/list-products.controller.ts";
import type { FindProductByIdController } from "../controllers/find-product-by-id.controller.ts";
import type { UpdateProductController } from "../controllers/update-product.controller.ts";
import type { DeleteProductController } from "../controllers/delete-product.controller.ts";



export function createProductsRouter(
    createProductController: CreateProductController,
    listProductsController: ListProductsController,
    findProductByIdController: FindProductByIdController,
    updateProductController: UpdateProductController,
    deleteProductController: DeleteProductController
) {

    const router = Router();

    router.post("/",
        requireJson,
        json({ limit: '64kb' }),
        validateBody(createProductSchema),
        async (request, response) => {
            const body = request.body;

            const product = await createProductController.handle(body);
            response.status(201).json(product);
        });


    router.get("/", async (_request, response) => {
        const products = await listProductsController.handle();
        response.status(200).json(products);
    });


    router.patch("/:id",
        requireJson,
        json({ limit: '64kb' }),
        validateBody(updateProductSchema),
        async (request, response) => {
            //La ruta "/:id" entrega un único segmento en runtime, pero el middleware hace perder la inferencia de tipos de Express.
            const id = request.params.id as string;
            const body = request.body;

            const product = await updateProductController.handle(id, body);
            response.status(200).json(product);
        });


    router.delete("/:id", async (request, response) => {
        const id = request.params.id;
        await deleteProductController.handle(id);
        response.status(204).send();
    });


    router.get("/:id", async (request, response) => {
        const id = request.params.id;
        const product = await findProductByIdController.handle(id);
        response.status(200).json(product);
    });


    router.all("/", (_request, response) => {
        response.set("Allow", "GET, POST");
        response.status(405).json({ error: "Method not allowed" });
    });


    router.all("/:id", (_request, response) => {
        response.set("Allow", "GET, PATCH, DELETE");
        response.status(405).json({ error: "Method not allowed" });
    });


    return router;
}
