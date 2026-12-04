import { describe, expect, test } from "vitest";
import { User } from "../../../../src/users/domain/entities/user.entity.ts";
import type { UserRole } from "../../../../src/users/domain/entities/user.entity.ts";
import { ValidationError } from "../../../../src/shared/domain/errors/domain.errors.ts";

describe('User Entity', () => {

    test('crea un usuario y normaliza su nombre e email', () => {

        const user  = User.create({ name: '   John Doe   ', email: 'JOHN.DOE@EXAMPLE.COM' })

        expect(user).toBeInstanceOf(User);
        expect(user.name).toBe('John Doe');
        expect(user.email).toBe('john.doe@example.com');
    });

    test.each([
        ['   John Doe   ', 'JOHN.DOE@EXAMPLE.COM', 'John Doe', 'john.doe@example.com'],
        ['   Jane Smith   ', 'JANE.SMITH@EXAMPLE.COM', 'Jane Smith', 'jane.smith@example.com']
    ])('normaliza el nombre y email para el usuario %s', (name, email, expectedName, expectedEmail) => {
        const user = User.create({ name, email });
        expect(user.name).toBe(expectedName);
        expect(user.email).toBe(expectedEmail);
    });

    test('genera un identificador con formato UUID v4', () => {
        const user = User.create({ name: 'John Doe', email: 'john.doe@example.com' });

        expect(user.id).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
        );
    });

    test('asigna identificadores diferentes a dos usuarios creados', () => {
        const firstUser = User.create({ name: 'John Doe', email: 'john.doe@example.com' });
        const secondUser = User.create({ name: 'Jane Doe', email: 'jane.doe@example.com' });

        expect(firstUser.id).not.toBe(secondUser.id);
    });

    describe('User.fromPersistence', () => {

        test('conserva el identificador persistido sin generar uno nuevo', () => {
            const user = User.fromPersistence({
                id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
                name: 'John Doe',
                email: 'john.doe@example.com',
                role: 'admin'
            });

            expect(user).toBeInstanceOf(User);
            expect(user.id).toBe('aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee');
        });

        test('reconstruye todos los campos aplicando las limpiezas existentes', () => {
            const user = User.fromPersistence({
                id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
                name: '   Jane Doe   ',
                email: 'JANE.DOE@EXAMPLE.COM',
                role: 'sales'
            });

            expect(user.name).toBe('Jane Doe');
            expect(user.email).toBe('jane.doe@example.com');
            expect(user.role).toBe('sales');
        });

        test('devuelve una instancia congelada', () => {
            const user = User.fromPersistence({
                id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
                name: 'John Doe',
                email: 'john.doe@example.com',
                role: 'user'
            });

            expect(Object.isFrozen(user)).toBe(true);
        });

        test('rechaza con ValidationError cuando el nombre está vacío', () => {
            const reconstruction = () => User.fromPersistence({
                id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
                name: '   ',
                email: 'john.doe@example.com',
                role: 'user'
            });

            expect(reconstruction).toThrow(ValidationError);
        });

        test('rechaza con ValidationError cuando el email es inválido', () => {
            const reconstruction = () => User.fromPersistence({
                id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
                name: 'John Doe',
                email: 'johndoeexample.com',
                role: 'user'
            });

            expect(reconstruction).toThrow(ValidationError);
        });

        test('rechaza con ValidationError cuando el rol no es válido', () => {
            const invalidRole: string = 'owner';
            const reconstruction = () => User.fromPersistence({
                id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
                name: 'John Doe',
                email: 'john.doe@example.com',
                role: invalidRole as UserRole
            });

            expect(reconstruction).toThrow(ValidationError);
        });
    });
});