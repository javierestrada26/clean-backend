import { describe, expect, test } from "vitest";
import { Product } from "../../../../src/products/domain/entities/product.entity.ts";
import { InMemoryProductRepository } from "../../../../src/products/infrastructure/repositories/in-memory.product-repository.ts";

describe('InMemoryProductRepository', () => {

    function createProduct(overrides: Partial<{
        name: string;
        price: number;
        stock: number;
        description: string;
        category: string;
        images: string[];
    }> = {}) {
        return Product.create({
            name: 'Camiseta de algodón',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
            ...overrides,
        });
    }

    test('devuelve null cuando el producto no existe por id', async () => {
        const repository = new InMemoryProductRepository();

        const found = await repository.findById('00000000-0000-4000-8000-000000000000');

        expect(found).toBeNull();
    });

    test('devuelve una lista vacía cuando no hay productos', async () => {
        const repository = new InMemoryProductRepository();

        const products = await repository.findAll();

        expect(products).toEqual([]);
    });

    test('crea un producto y lo recupera por id', async () => {
        const repository = new InMemoryProductRepository();
        const product = createProduct();

        await repository.create(product);

        const found = await repository.findById(product.id);
        expect(found).toBeInstanceOf(Product);
        expect(found?.name).toBe('Camiseta de algodón');
        expect(found?.price).toBe(1500);
        expect(found?.stock).toBe(10);
        expect(found?.description).toBe('Camiseta de algodón orgánico');
        expect(found?.category).toBe('ropa');
    });

    test('devuelve todos los productos creados', async () => {
        const repository = new InMemoryProductRepository();
        const firstProduct = createProduct({ name: 'Camiseta de algodón' });
        const secondProduct = createProduct({ name: 'Pantalón de mezclilla', price: 2500 });

        await repository.create(firstProduct);
        await repository.create(secondProduct);

        const products = await repository.findAll();
        expect(products).toHaveLength(2);
        expect(products).toContain(firstProduct);
        expect(products).toContain(secondProduct);
    });

    test('rechaza crear dos productos con el mismo id', async () => {
        const repository = new InMemoryProductRepository();
        const product = createProduct();

        await repository.create(product);

        await expect(repository.create(product)).rejects.toThrow(
            new Error(`Product with id ${product.id} already exists.`)
        );
    });

    test('actualiza un producto existente y conserva los campos no modificados', async () => {
        const repository = new InMemoryProductRepository();
        const product = createProduct({ images: ['https://example.com/camiseta.png'] });
        await repository.create(product);

        const updatedProduct = product.update({ price: 2000 });
        await repository.update(updatedProduct);

        const found = await repository.findById(product.id);
        expect(found?.price).toBe(2000);
        expect(found?.name).toBe(product.name);
        expect(found?.images).toEqual(['https://example.com/camiseta.png']);
    });

    test('rechaza actualizar un producto que no existe', async () => {
        const repository = new InMemoryProductRepository();
        const product = createProduct();

        await expect(repository.update(product)).rejects.toThrow(
            new Error(`Product with id ${product.id} does not exist.`)
        );
    });

    test('elimina un producto existente y deja de recuperarlo por id', async () => {
        const repository = new InMemoryProductRepository();
        const product = createProduct();
        await repository.create(product);

        const deleted = await repository.delete(product.id);

        expect(deleted).toBe(true);
        expect(await repository.findById(product.id)).toBeNull();
    });

    test('devuelve false al eliminar un producto que no existe', async () => {
        const repository = new InMemoryProductRepository();

        const deleted = await repository.delete('00000000-0000-4000-8000-000000000000');

        expect(deleted).toBe(false);
    });
});
