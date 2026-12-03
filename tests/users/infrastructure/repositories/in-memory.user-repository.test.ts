import { describe, expect, test } from "vitest";
import { User } from "../../../../src/users/domain/entities/user.entity.ts";
import { InMemoryUserRepository } from "../../../../src/users/infrastructure/repositories/in-memory.user-repository.ts";

describe('InMemoryUserRepository', () => {

    test('devuelve null cuando el usuario no existe', async () => {
        const repository = new InMemoryUserRepository();

        const found = await repository.findByEmail('john.doe@example.com');

        expect(found).toBeNull();
    });

    test('crea un usuario y lo recupera por email', async () => {
        const repository = new InMemoryUserRepository();
        const user = User.create({ name: 'John Doe', email: 'john.doe@example.com' });

        await repository.create(user);

        const found = await repository.findByEmail(user.email);
        expect(found).toBeInstanceOf(User);
        expect(found?.name).toBe('John Doe');
        expect(found?.email).toBe('john.doe@example.com');
    });

    test('rechaza crear dos veces un usuario con el mismo email', async () => {
        const repository = new InMemoryUserRepository();
        const user = User.create({ name: 'John Doe', email: 'john.doe@example.com' });

        await repository.create(user);

        await expect(repository.create(user)).rejects.toThrow(
            new Error('User with email john.doe@example.com already exists.')
        );
    });
});
