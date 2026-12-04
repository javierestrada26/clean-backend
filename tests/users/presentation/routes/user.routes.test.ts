import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Server } from "node:http";
import { createApp } from "../../../../src/app.composition.ts";

interface UserJsonResponse {
    id: string;
    name: string;
    email: string;
    role: string;
}

interface ErrorJsonResponse {
    error: string;
}

describe('User routes', () => {

    let server: Server;
    let baseUrl: string;
    let previousDatabasePath: string | undefined;

    //Arranca el servidor Express en un puerto efímero para validar la vertical completa con fetch nativo.
    //La persistencia de usuarios se aísla configurando DATABASE_PATH en memoria antes de componer la aplicación.
    beforeAll(async () => {
        previousDatabasePath = process.env.DATABASE_PATH;
        process.env.DATABASE_PATH = ":memory:";

        const app = createApp();
        server = app.listen(0);
        await new Promise<void>((resolve) => {
            server.once("listening", () => resolve());
        });

        const address = server.address();
        if (address === null || typeof address === "string") {
            throw new Error("El servidor no está escuchando en un puerto TCP");
        }
        baseUrl = `http://127.0.0.1:${address.port}`;
    });

    afterAll(async () => {
        server.closeAllConnections();
        await new Promise<void>((resolve, reject) => {
            server.close((error) => (error ? reject(error) : resolve()));
        });

        //Restaura el entorno tras las pruebas.
        if (previousDatabasePath === undefined) {
            delete process.env.DATABASE_PATH;
        } else {
            process.env.DATABASE_PATH = previousDatabasePath;
        }
    });

    async function postUser(body: unknown): Promise<Response> {
        return fetch(`${baseUrl}/users`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
    }

    async function readUser(response: Response): Promise<UserJsonResponse> {
        return (await response.json()) as UserJsonResponse;
    }

    async function readError(response: Response): Promise<ErrorJsonResponse> {
        return (await response.json()) as ErrorJsonResponse;
    }

    test('POST /users devuelve 201 con el usuario creado', async () => {
        const response = await postUser({ name: 'John Doe', email: 'JOHN.DOE@ROUTES.TEST' });

        expect(response.status).toBe(201);

        const user = await readUser(response);
        expect(user.id).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
        );
        expect(user.name).toBe('John Doe');
        expect(user.email).toBe('john.doe@routes.test');
        expect(user.role).toBe('user');
    });

    test('GET /users/:email devuelve 200 con el mismo identificador', async () => {
        const created = await postUser({ name: 'Jane Doe', email: 'JANE.DOE@ROUTES.TEST' });
        const createdUser = await readUser(created);

        const response = await fetch(`${baseUrl}/users/${createdUser.email}`);

        expect(response.status).toBe(200);

        const user = await readUser(response);
        expect(user.id).toBe(createdUser.id);
        expect(user.name).toBe('Jane Doe');
        expect(user.email).toBe('jane.doe@routes.test');
        expect(user.role).toBe('user');
    });

    test('GET /users/:email devuelve 404 cuando el email no existe', async () => {
        const response = await fetch(`${baseUrl}/users/unknown@routes.test`);

        expect(response.status).toBe(404);

        const body = await readError(response);
        expect(body.error).toBe('User with email unknown@routes.test not found');
    });

    test('POST /users devuelve 409 cuando el registro está duplicado', async () => {
        const first = await postUser({ name: 'John Doe', email: 'DUPLICATE@ROUTES.TEST' });
        expect(first.status).toBe(201);

        const second = await postUser({ name: 'John Duplicate', email: 'duplicate@routes.test' });

        expect(second.status).toBe(409);

        const body = await readError(second);
        expect(body.error).toBe('User with this email already exists');
    });
});
