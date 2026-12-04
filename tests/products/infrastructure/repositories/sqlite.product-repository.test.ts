import { afterEach, describe, expect, test } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
});
