import { afterEach, describe, expect, test } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { User } from "../../../../src/users/domain/entities/user.entity.ts";
import { SqliteUserRepository } from "../../../../src/users/infrastructure/repositories/sqlite.user-repository.ts";

describe('SqliteUserRepository', () => {

    const openRepositories: SqliteUserRepository[] = [];
    const temporaryDirectories: string[] = [];

    function createRepository(databasePath?: string): SqliteUserRepository {
        const repository = new SqliteUserRepository(databasePath);
        openRepositories.push(repository);
        return repository;
    }

    function createTemporaryDirectory(): string {
        const directory = mkdtempSync(join(tmpdir(), "clean-backend-users-"));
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

    test('devuelve null cuando el usuario no existe', async () => {
        const repository = createRepository(":memory:");

        const found = await repository.findByEmail('john.doe@example.com');

        expect(found).toBeNull();
    });

    test('crea un usuario y lo recupera por email conservando el identificador', async () => {
        const repository = createRepository(":memory:");
        const user = User.create({ name: 'John Doe', email: 'john.doe@example.com' });

        await repository.create(user);

        const found = await repository.findByEmail(user.email);
        expect(found).toBeInstanceOf(User);
        expect(found?.id).toBe(user.id);
        expect(found?.name).toBe('John Doe');
        expect(found?.email).toBe('john.doe@example.com');
        expect(found?.role).toBe('user');
    });

    test('rechaza crear dos veces un usuario con el mismo email', async () => {
        const repository = createRepository(":memory:");
        const user = User.create({ name: 'John Doe', email: 'john.doe@example.com' });
        const duplicate = User.create({ name: 'John Duplicate', email: 'john.doe@example.com' });

        await repository.create(user);

        await expect(repository.create(duplicate)).rejects.toThrow(
            new Error('User with email john.doe@example.com already exists.')
        );
    });

    test('deja propagar los errores que no son un duplicado de email', async () => {
        const repository = createRepository(":memory:");
        const user = User.create({ name: 'John Doe', email: 'john.doe@example.com' });

        repository.close();

        await expect(repository.create(user)).rejects.toThrow('The database connection is not open');
        await expect(repository.create(user)).rejects.not.toThrow(
            'User with email john.doe@example.com already exists.'
        );
    });

    test('crea el directorio padre cuando la ruta es un archivo y no existe', async () => {
        const temporaryDirectory = createTemporaryDirectory();
        const databasePath = join(temporaryDirectory, "nested", "users.sqlite");
        const repository = createRepository(databasePath);
        const user = User.create({ name: 'John Doe', email: 'john.doe@example.com' });

        await repository.create(user);

        const found = await repository.findByEmail(user.email);
        expect(found).toBeInstanceOf(User);
        expect(found?.id).toBe(user.id);
    });

    test('un usuario sigue disponible al cerrar la instancia y abrir otra sobre el mismo archivo', async () => {
        const databasePath = join(createTemporaryDirectory(), "users.sqlite");
        const user = User.create({ name: 'John Doe', email: 'john.doe@example.com' });

        const firstRepository = createRepository(databasePath);
        await firstRepository.create(user);
        firstRepository.close();

        const secondRepository = createRepository(databasePath);
        const found = await secondRepository.findByEmail(user.email);

        expect(found).toBeInstanceOf(User);
        expect(found?.id).toBe(user.id);
        expect(found?.name).toBe('John Doe');
        expect(found?.email).toBe('john.doe@example.com');
        expect(found?.role).toBe('user');
    });
});
