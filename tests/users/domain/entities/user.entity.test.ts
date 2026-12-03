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
});