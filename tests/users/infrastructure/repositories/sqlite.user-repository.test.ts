import { describe, expect, test } from "vitest";
import { SqliteUserRepository } from "../../../../src/users/infrastructure/repositories/sqlite.user-repository.ts";

describe('SqliteUserRepository', () => {

    test('devuelve null cuando el usuario no existe', async () => {
        const repository = new SqliteUserRepository(":memory:");

        const found = await repository.findByEmail('john.doe@example.com');

        expect(found).toBeNull();

        repository.close();
    });
});
