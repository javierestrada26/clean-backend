import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Server } from "node:http";
import { createApp } from "../../../../src/app.composition.ts";

interface ProductJsonResponse {
    id: string;
    name: string;
    price: number;
    stock: number;
    description: string;
    category: string;
    images: string[];
}

interface ErrorJsonResponse {
    error: string;
}

describe('Product routes', () => {

    let server: Server;
    let baseUrl: string;
    let previousDatabasePath: string | undefined;

    //Arranca el servidor Express en un puerto efímero para validar la vertical completa con fetch nativo.
    //La persistencia de productos se aísla configurando DATABASE_PATH en memoria antes de componer la aplicación.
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

    async function postProduct(body: unknown): Promise<Response> {
        return fetch(`${baseUrl}/products`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
    }

    async function patchProduct(id: string, body: unknown): Promise<Response> {
        return fetch(`${baseUrl}/products/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
    }

    async function deleteProduct(id: string): Promise<Response> {
        return fetch(`${baseUrl}/products/${id}`, { method: "DELETE" });
    }

    async function readProduct(response: Response): Promise<ProductJsonResponse> {
        return (await response.json()) as ProductJsonResponse;
    }

    async function readError(response: Response): Promise<ErrorJsonResponse> {
        return (await response.json()) as ErrorJsonResponse;
    }

    test('POST /products devuelve 201 con el producto creado', async () => {
        const response = await postProduct({
            name: 'Camiseta 100',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
            images: ['https://example.com/camiseta-100.png'],
        });

        expect(response.status).toBe(201);

        const product = await readProduct(response);
        expect(product.id).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
        );
        expect(product.name).toBe('Camiseta 100');
        expect(product.price).toBe(1500);
        expect(product.stock).toBe(10);
        expect(product.description).toBe('Camiseta de algodón orgánico');
        expect(product.category).toBe('ropa');
        expect(product.images).toEqual(['https://example.com/camiseta-100.png']);
    });

    test('POST /products usa images vacío cuando se omite el campo', async () => {
        const response = await postProduct({
            name: 'Camiseta 101',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
        });

        expect(response.status).toBe(201);

        const product = await readProduct(response);
        expect(product.images).toEqual([]);
    });

    test('POST /products recorta los textos del producto', async () => {
        const response = await postProduct({
            name: '   Camiseta 102   ',
            price: 1500,
            stock: 10,
            description: '   Camiseta de algodón orgánico   ',
            category: '   ropa   ',
        });

        expect(response.status).toBe(201);

        const product = await readProduct(response);
        expect(product.name).toBe('Camiseta 102');
        expect(product.description).toBe('Camiseta de algodón orgánico');
        expect(product.category).toBe('ropa');
    });

    test('POST /products devuelve 400 cuando falta un campo del cuerpo', async () => {
        const response = await postProduct({ name: 'Camiseta 103' });

        expect(response.status).toBe(400);

        const body = await readError(response);
        expect(body.error).toBeDefined();
    });

    test.each([
        [0],
        [-100]
    ])('POST /products devuelve 400 cuando el price no es válido para el dominio (%s)', async (price) => {
        const response = await postProduct({
            name: 'Camiseta 104',
            price,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
        });

        expect(response.status).toBe(400);

        const body = await readError(response);
        expect(body.error).toBe('Price must be a finite number greater than zero');
    });

    test.each([
        [-5],
        [1.5]
    ])('POST /products devuelve 400 cuando el stock no es válido para el dominio (%s)', async (stock) => {
        const response = await postProduct({
            name: 'Camiseta 105',
            price: 1500,
            stock,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
        });

        expect(response.status).toBe(400);

        const body = await readError(response);
        expect(body.error).toBe('Stock must be an integer greater than or equal to zero');
    });

    test('POST /products devuelve 400 cuando una imagen no es una URL válida', async () => {
        const response = await postProduct({
            name: 'Camiseta 106',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
            images: ['not-a-url'],
        });

        expect(response.status).toBe(400);

        const body = await readError(response);
        expect(body.error).toBe('Images must be valid URLs');
    });

    test('GET /products devuelve 200 con los productos creados', async () => {
        await postProduct({
            name: 'Camiseta 200',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
        });
        await postProduct({
            name: 'Pantalón 201',
            price: 2500,
            stock: 5,
            description: 'Pantalón de mezclilla clásico',
            category: 'ropa',
        });

        const response = await fetch(`${baseUrl}/products`);

        expect(response.status).toBe(200);

        const products = (await response.json()) as ProductJsonResponse[];
        expect(Array.isArray(products)).toBe(true);
        expect(products.some((product) => product.name === 'Camiseta 200')).toBe(true);
        expect(products.some((product) => product.name === 'Pantalón 201')).toBe(true);
    });

    test('GET /products/:id devuelve 200 con el producto creado', async () => {
        const created = await postProduct({
            name: 'Camiseta 300',
            price: 3500,
            stock: 3,
            description: 'Camiseta deportiva transpirable',
            category: 'deportes',
        });
        const createdProduct = await readProduct(created);

        const response = await fetch(`${baseUrl}/products/${createdProduct.id}`);

        expect(response.status).toBe(200);

        const product = await readProduct(response);
        expect(product.id).toBe(createdProduct.id);
        expect(product.name).toBe('Camiseta 300');
        expect(product.price).toBe(3500);
    });

    test('GET /products/:id devuelve 404 cuando no existe', async () => {
        const response = await fetch(`${baseUrl}/products/00000000-0000-4000-8000-000000000000`);

        expect(response.status).toBe(404);

        const body = await readError(response);
        expect(body.error).toBe('Product with id 00000000-0000-4000-8000-000000000000 not found');
    });

    test('PATCH /products/:id actualiza solo los campos recibidos', async () => {
        const created = await postProduct({
            name: 'Camiseta 400',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
            images: ['https://example.com/camiseta-400.png'],
        });
        const createdProduct = await readProduct(created);

        const response = await patchProduct(createdProduct.id, { price: 2000, stock: 3 });

        expect(response.status).toBe(200);

        const product = await readProduct(response);
        expect(product.id).toBe(createdProduct.id);
        expect(product.name).toBe('Camiseta 400');
        expect(product.price).toBe(2000);
        expect(product.stock).toBe(3);
        expect(product.description).toBe('Camiseta de algodón orgánico');
        expect(product.category).toBe('ropa');
        expect(product.images).toEqual(['https://example.com/camiseta-400.png']);
    });

    test('PATCH /products/:id reemplaza la lista completa de imágenes', async () => {
        const created = await postProduct({
            name: 'Camiseta 401',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
            images: [
                'https://example.com/camiseta-401.png',
                'https://example.com/camiseta-401-2.png',
            ],
        });
        const createdProduct = await readProduct(created);

        const response = await patchProduct(createdProduct.id, {
            images: ['https://example.com/camiseta-401-nueva.png'],
        });

        expect(response.status).toBe(200);

        const product = await readProduct(response);
        expect(product.images).toEqual(['https://example.com/camiseta-401-nueva.png']);
    });

    test.each([
        [{}],
        [{ unknown: 'field' }]
    ])('PATCH /products/:id devuelve 400 cuando el cuerpo no tiene campos editables', async (body) => {
        const created = await postProduct({
            name: 'Camiseta 402',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
        });
        const createdProduct = await readProduct(created);

        const response = await patchProduct(createdProduct.id, body);

        expect(response.status).toBe(400);

        const errorBody = await readError(response);
        expect(errorBody.error).toBe('La actualización debe incluir al menos un campo');
    });

    test('PATCH /products/:id devuelve 400 cuando el cambio es inválido para el dominio', async () => {
        const created = await postProduct({
            name: 'Camiseta 403',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
        });
        const createdProduct = await readProduct(created);

        const response = await patchProduct(createdProduct.id, { price: 0 });

        expect(response.status).toBe(400);

        const body = await readError(response);
        expect(body.error).toBe('Price must be a finite number greater than zero');
    });

    test('PATCH /products/:id devuelve 404 cuando no existe', async () => {
        const response = await patchProduct('00000000-0000-4000-8000-000000000000', { price: 2000 });

        expect(response.status).toBe(404);

        const body = await readError(response);
        expect(body.error).toBe('Product with id 00000000-0000-4000-8000-000000000000 not found');
    });

    test('DELETE /products/:id elimina el producto y luego devuelve 404 al consultarlo', async () => {
        const created = await postProduct({
            name: 'Camiseta 500',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
        });
        const createdProduct = await readProduct(created);

        const deleteResponse = await deleteProduct(createdProduct.id);

        expect(deleteResponse.status).toBe(204);
        expect(await deleteResponse.text()).toBe('');

        const getResponse = await fetch(`${baseUrl}/products/${createdProduct.id}`);
        expect(getResponse.status).toBe(404);
    });

    test('DELETE /products/:id devuelve 404 cuando no existe', async () => {
        const response = await deleteProduct('00000000-0000-4000-8000-000000000000');

        expect(response.status).toBe(404);

        const body = await readError(response);
        expect(body.error).toBe('Product with id 00000000-0000-4000-8000-000000000000 not found');
    });
});
