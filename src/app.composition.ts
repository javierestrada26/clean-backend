import { Router } from "express";
import { createExpressApp } from "./server/presentation/config/express.config.ts";
import { createPublicRoutes } from "./server/presentation/routes/public.routes.ts";
import { createUsersModule } from "./users/user.composition.ts";
import { createPaymentsModule } from "./payments/payment.composition.ts";
import { createProductsModule } from "./products/product.composition.ts";

export function createApp(){

    //modules
    const usersModule = createUsersModule(); //Conexión SQLite independiente sobre la ruta compartida: DATABASE_PATH o "data/clean-backend.sqlite" por defecto.
    const paymentsModule = createPaymentsModule(); //Conexión independiente sobre la misma ruta compartida.
    const productsModule = createProductsModule(); //Conexión independiente sobre la misma ruta compartida.

    //Registra el cierre de las conexiones SQLite al terminar el proceso.
    process.once("exit", () => {
        usersModule.close();
        paymentsModule.close();
        productsModule.close();
    });

    const router = Router();

    router.use("/", createPublicRoutes());
    router.use("/users", usersModule.router);
    router.use("/payments", paymentsModule.router);
    router.use("/products", productsModule.router);


    return createExpressApp(router);
}