import { afterEach, describe, expect, test } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Product } from "../../../../src/products/domain/entities/product.entity.ts";
import type { CreateProductData } from "../../../../src/products/domain/entities/product.entity.ts";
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

    const baseProductData = {
        name: 'Camiseta de algodón',
        price: 1500,
        stock: 10,
        description: 'Camiseta de algodón orgánico',
        category: 'ropa',
        images: ['https://example.com/camiseta.png'],
    };

    function createProduct(overrides: Partial<CreateProductData> = {}): Product {
        return Product.create({ ...baseProductData, ...overrides });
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
        const product = Product.fromPersistence({ id: 'producto-1', ...baseProductData });
        const duplicate = Product.fromPersistence({ ...baseProductData, id: 'producto-1', name: 'Otra camiseta' });

        await repository.create(product);

        await expect(repository.create(duplicate)).rejects.toThrow(
            new Error('Product with id producto-1 already exists.')
        );
    });

    test('actualiza parcialmente un producto y conserva el resto de campos', async () => {
        const repository = createRepository(":memory:");
        const product = createProduct();
        await repository.create(product);

        const updatedProduct = product.update({ price: 2000, stock: 3 });
        await repository.update(updatedProduct);

        const found = await repository.findById(product.id);
        expect(found?.id).toBe(product.id);
        expect(found?.name).toBe('Camiseta de algodón');
        expect(found?.price).toBe(2000);
        expect(found?.stock).toBe(3);
        expect(found?.description).toBe('Camiseta de algodón orgánico');
        expect(found?.category).toBe('ropa');
        expect(found?.images).toEqual(['https://example.com/camiseta.png']);
    });

    test('reemplaza la lista completa de imágenes al actualizarlas', async () => {
        const repository = createRepository(":memory:");
        const product = createProduct({
            images: ['https://example.com/camiseta.png', 'https://example.com/camiseta-2.png'],
        });
        await repository.create(product);

        const updatedProduct = product.update({ images: ['https://example.com/camiseta-nueva.png'] });
        await repository.update(updatedProduct);

        const found = await repository.findById(product.id);
        expect(found?.images).toEqual(['https://example.com/camiseta-nueva.png']);
    });

    test('actualizar un producto inexistente lanza el error correspondiente', async () => {
        const repository = createRepository(":memory:");
        const product = Product.fromPersistence({ id: 'producto-fantasma', ...baseProductData });

        await expect(repository.update(product)).rejects.toThrow(
            new Error('Product with id producto-fantasma does not exist.')
        );
    });

    test('delete devuelve true al eliminar y false cuando el producto no existe', async () => {
        const repository = createRepository(":memory:");
        const product = createProduct();
        await repository.create(product);

        expect(await repository.delete('producto-fantasma')).toBe(false);
        expect(await repository.delete(product.id)).toBe(true);

        expect(await repository.findById(product.id)).toBeNull();
        expect(await repository.delete(product.id)).toBe(false);
    });

    test('findAll devuelve los productos en orden de inserción', async () => {
        const repository = createRepository(":memory:");
        const first = createProduct({ name: 'Camiseta de algodón' });
        const second = createProduct({ name: 'Pantalón de mezclilla' });
        const third = createProduct({ name: 'Gorra bordada' });

        await repository.create(first);
        await repository.create(second);
        await repository.create(third);

        const products = await repository.findAll();

        expect(products.map((product) => product.id)).toEqual([first.id, second.id, third.id]);
    });

    test('crea el directorio padre cuando la ruta es un archivo y no existe', async () => {
        const temporaryDirectory = createTemporaryDirectory();
        const databasePath = join(temporaryDirectory, "nested", "products.sqlite");
        const repository = createRepository(databasePath);
        const product = createProduct();

        await repository.create(product);

        const found = await repository.findById(product.id);
        expect(found).toBeInstanceOf(Product);
        expect(found?.id).toBe(product.id);
    });

    test('un producto sigue disponible al cerrar la instancia y abrir otra sobre el mismo archivo', async () => {
        const databasePath = join(createTemporaryDirectory(), "products.sqlite");
        const product = createProduct({
            images: ['https://example.com/camiseta.png', 'https://example.com/camiseta-2.png'],
        });

        const firstRepository = createRepository(databasePath);
        await firstRepository.create(product);
        firstRepository.close();

        const secondRepository = createRepository(databasePath);
        const found = await secondRepository.findById(product.id);

        expect(found).toBeInstanceOf(Product);
        expect(found?.id).toBe(product.id);
        expect(found?.name).toBe('Camiseta de algodón');
        expect(found?.price).toBe(1500);
        expect(found?.stock).toBe(10);
        expect(found?.description).toBe('Camiseta de algodón orgánico');
        expect(found?.category).toBe('ropa');
        expect(found?.images).toEqual(['https://example.com/camiseta.png', 'https://example.com/camiseta-2.png']);
    });

    test('deja propagar los errores que no son un duplicado de id', async () => {
        const repository = createRepository(":memory:");
        const product = createProduct();

        repository.close();

        await expect(repository.create(product)).rejects.toThrow('The database connection is not open');
        await expect(repository.create(product)).rejects.not.toThrow(
            new Error(`Product with id ${product.id} already exists.`)
        );
    });
});
