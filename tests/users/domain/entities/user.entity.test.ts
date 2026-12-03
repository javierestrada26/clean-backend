import { describe, expect, test } from "vitest";
import { User } from "../../../../src/users/domain/entities/user.entity.ts";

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
});