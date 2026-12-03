import { Router } from "express";



export function createPublicRoutes() {

    const router = Router();
    router.get("/", (_request, response) => {
        response.json({ message: "Welcome to the API" });
    });


    return router;
}