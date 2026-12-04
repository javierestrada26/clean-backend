import { afterEach, describe, expect, test } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Product } from "../../../../src/products/domain/entities/product.entity.ts";
import { SqliteProductRepository } from "../../../../src/products/infrastructure/repositories/sqlite.product-repository.ts";

describe('SqliteProductRepository', () => {

    const openRepositories: SqliteProductRepository[] = [];
    const temporaryDirectories: string[] = [];

    function createRepository(databasePath?: string): SqliteProductRepository {
        const repository = new SqliteProductRepository(databasePath);
        openRepositories.push(repository);
        return repository;
    }

    function createTemporaryDirectory(): string {
        const directory = mkdtempSync(join(tmpdir(), "clean-backend-products-"));
        temporaryDirectories.push(directory);
        return directory;
    }

    afterEach(() => {
        while (openRepositories.length > 0) {
            openRepositories.pop()?.close();
        }

        for (const directory of temporaryDirectories.splice(0)) {
            rmSync(directory, { recursive: true, force: true });
        }
    });

    test('devuelve null cuando busca un producto sobre una base vacía', async () => {
        const repository = createRepository(":memory:");

        const found = await repository.findById('producto-1');

        expect(found).toBeNull();
    });

    test('findAll devuelve una lista vacía cuando la tabla no tiene productos', async () => {
        const repository = createRepository(":memory:");

        const products = await repository.findAll();

        expect(products).toEqual([]);
    });

    test('crea un producto y lo recupera por id conservando todos sus campos', async () => {
        const repository = createRepository(":memory:");
        const product = Product.create({
            name: 'Camiseta de algodón',
            price: 1500.5,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
            images: ['https://example.com/camiseta.png', 'https://example.com/camiseta-2.png'],
        });

        await repository.create(product);

        const found = await repository.findById(product.id);
        expect(found).toBeInstanceOf(Product);
        expect(found?.id).toBe(product.id);
        expect(found?.name).toBe('Camiseta de algodón');
        expect(found?.price).toBe(1500.5);
        expect(found?.stock).toBe(10);
        expect(found?.description).toBe('Camiseta de algodón orgánico');
        expect(found?.category).toBe('ropa');
        expect(found?.images).toEqual(['https://example.com/camiseta.png', 'https://example.com/camiseta-2.png']);
    });

    test('rechaza crear dos veces un producto con el mismo id', async () => {
        const repository = createRepository(":memory:");
        const baseProduct = {
            name: 'Camiseta de algodón',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
            images: ['https://example.com/camiseta.png'],
        };
        const product = Product.fromPersistence({ id: 'producto-1', ...baseProduct });
        const duplicate = Product.fromPersistence({ ...baseProduct, id: 'producto-1', name: 'Otra camiseta' });

        await repository.create(product);

        await expect(repository.create(duplicate)).rejects.toThrow(
            new Error('Product with id producto-1 already exists.')
        );
    });
});
