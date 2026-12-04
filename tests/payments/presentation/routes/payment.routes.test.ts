import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Server } from "node:http";
import { createApp } from "../../../../src/app.composition.ts";

interface PaymentJsonResponse {
    id: string;
    reference: string;
    amount: number;
    status: string;
    createdAt: string;
    updatedAt: string;
    customerId: string;
}

interface ErrorJsonResponse {
    error: string;
}

describe('Payment routes', () => {

    let server: Server;
    let baseUrl: string;
    let previousDatabasePath: string | undefined;

    //Arranca el servidor Express en un puerto efímero para validar la vertical completa con fetch nativo.
    //La persistencia de pagos se aísla configurando DATABASE_PATH en memoria antes de componer la aplicación.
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

    async function postPayment(body: unknown): Promise<Response> {
        return fetch(`${baseUrl}/payments`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
    }

    async function readPayment(response: Response): Promise<PaymentJsonResponse> {
        return (await response.json()) as PaymentJsonResponse;
    }

    async function readError(response: Response): Promise<ErrorJsonResponse> {
        return (await response.json()) as ErrorJsonResponse;
    }

    test('POST /payments devuelve 201 con el pago creado', async () => {
        const response = await postPayment({ reference: 'ORD-100', amount: 1500, customerId: 'customer-1' });

        expect(response.status).toBe(201);

        const payment = await readPayment(response);
        expect(payment.id).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
        );
        expect(payment.reference).toBe('ORD-100');
        expect(payment.amount).toBe(1500);
        expect(payment.customerId).toBe('customer-1');
        expect(payment.status).toBe('pending');
        expect(typeof payment.createdAt).toBe('string');
        expect(payment.updatedAt).toBe(payment.createdAt);
    });

    test('POST /payments recorta la referencia y el customerId', async () => {
        const response = await postPayment({ reference: '   ORD-101   ', amount: 1500, customerId: '   customer-1   ' });

        expect(response.status).toBe(201);

        const payment = await readPayment(response);
        expect(payment.reference).toBe('ORD-101');
        expect(payment.customerId).toBe('customer-1');
    });

    test('POST /payments devuelve 400 cuando falta un campo del cuerpo', async () => {
        const response = await postPayment({ reference: 'ORD-102' });

        expect(response.status).toBe(400);

        const body = await readError(response);
        expect(body.error).toBeDefined();
    });

    test.each([
        [0],
        [-100]
    ])('POST /payments devuelve 400 cuando el amount no es válido para el dominio (%s)', async (amount) => {
        const response = await postPayment({ reference: 'ORD-103', amount, customerId: 'customer-1' });

        expect(response.status).toBe(400);

        const body = await readError(response);
        expect(body.error).toBe('Amount must be a finite number greater than zero');
    });

    test('POST /payments devuelve 409 cuando la referencia ya existe', async () => {
        const first = await postPayment({ reference: 'ORD-104', amount: 1500, customerId: 'customer-1' });
        expect(first.status).toBe(201);

        const second = await postPayment({ reference: 'ORD-104', amount: 2000, customerId: 'customer-2' });

        expect(second.status).toBe(409);

        const body = await readError(second);
        expect(body.error).toBe('Payment with this reference already exists');
    });

    test('GET /payments/reference/:reference devuelve 200 con el pago creado', async () => {
        const created = await postPayment({ reference: 'ORD-200', amount: 2500, customerId: 'customer-2' });
        const createdPayment = await readPayment(created);

        const response = await fetch(`${baseUrl}/payments/reference/ORD-200`);

        expect(response.status).toBe(200);

        const payment = await readPayment(response);
        expect(payment.id).toBe(createdPayment.id);
        expect(payment.reference).toBe('ORD-200');
        expect(payment.amount).toBe(2500);
        expect(payment.status).toBe('pending');
    });

    test('GET /payments/reference/:reference devuelve 404 cuando no existe', async () => {
        const response = await fetch(`${baseUrl}/payments/reference/ORD-404`);

        expect(response.status).toBe(404);

        const body = await readError(response);
        expect(body.error).toBe('Payment with reference ORD-404 not found');
    });

    test('GET /payments/reference/:reference distingue mayúsculas de minúsculas', async () => {
        await postPayment({ reference: 'ORD-201', amount: 1500, customerId: 'customer-1' });

        const response = await fetch(`${baseUrl}/payments/reference/ord-201`);

        expect(response.status).toBe(404);
    });

    test('GET /payments/:id devuelve 200 con el pago creado', async () => {
        const created = await postPayment({ reference: 'ORD-300', amount: 3500, customerId: 'customer-3' });
        const createdPayment = await readPayment(created);

        const response = await fetch(`${baseUrl}/payments/${createdPayment.id}`);

        expect(response.status).toBe(200);

        const payment = await readPayment(response);
        expect(payment.id).toBe(createdPayment.id);
        expect(payment.reference).toBe('ORD-300');
    });

    test('GET /payments/:id devuelve 404 cuando no existe', async () => {
        const response = await fetch(`${baseUrl}/payments/00000000-0000-4000-8000-000000000000`);

        expect(response.status).toBe(404);

        const body = await readError(response);
        expect(body.error).toBe('Payment with id 00000000-0000-4000-8000-000000000000 not found');
    });

    test('la ruta de referencia se resuelve aunque la referencia parezca un identificador', async () => {
        const created = await postPayment({ reference: 'a3bb189e-8bf9-3888-9912-ace4e6543002', amount: 1500, customerId: 'customer-4' });
        const createdPayment = await readPayment(created);

        const response = await fetch(`${baseUrl}/payments/reference/a3bb189e-8bf9-3888-9912-ace4e6543002`);

        expect(response.status).toBe(200);

        const payment = await readPayment(response);
        expect(payment.id).toBe(createdPayment.id);
        expect(payment.reference).toBe('a3bb189e-8bf9-3888-9912-ace4e6543002');
    });
});
