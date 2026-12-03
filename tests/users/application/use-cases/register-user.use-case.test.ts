import { describe, expect, test, vi } from "vitest";
import { RegisterUserUseCase } from "../../../../src/users/application/use-cases/register-user.use-case.ts";
import { User } from "../../../../src/users/domain/entities/user.entity.ts";
import { ConflictError, ValidationError } from "../../../../src/shared/domain/errors/domain.errors.ts";
import type { UserRepository } from "../../../../src/users/domain/repositories/user.repository.ts";

describe('RegisterUserUseCase', () => {

    //Doble de prueba que implementa el contrato UserRepository, construido con vi.fn() para aislar el caso de uso de la persistencia.
    function createUserRepositoryMock() {
        return {
            findById: vi.fn(),
            findByEmail: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
        } satisfies UserRepository;
    }

    test('registra un usuario y devuelve el usuario normalizado', async () => {
        const repository = createUserRepositoryMock();
        repository.findByEmail.mockResolvedValue(null);
        const useCase = new RegisterUserUseCase(repository);

        const user = await useCase.execute({ name: '   John Doe   ', email: 'JOHN.DOE@EXAMPLE.COM' });

        expect(user).toBeInstanceOf(User);
        expect(user.name).toBe('John Doe');
        expect(user.email).toBe('john.doe@example.com');
        expect(repository.findByEmail).toHaveBeenCalledWith('john.doe@example.com');
        expect(repository.create).toHaveBeenCalledTimes(1);
        expect(repository.create).toHaveBeenCalledWith(user);
    });

    test('rechaza con ConflictError cuando el email ya existe', async () => {
        const repository = createUserRepositoryMock();
        const existingUser = User.create({ name: 'Jane Doe', email: 'john.doe@example.com' });
        repository.findByEmail.mockResolvedValue(existingUser);
        const useCase = new RegisterUserUseCase(repository);

        const registration = useCase.execute({ name: 'John Doe', email: 'JOHN.DOE@EXAMPLE.COM' });

        await expect(registration).rejects.toBeInstanceOf(ConflictError);
        await expect(registration).rejects.toThrow('User with this email already exists');

        expect(repository.create).not.toHaveBeenCalled();
    });

    test('rechaza con ValidationError cuando el nombre está vacío', async () => {
        const repository = createUserRepositoryMock();
        const useCase = new RegisterUserUseCase(repository);

        await expect(useCase.execute({ name: '', email: 'john.doe@example.com' })).rejects.toThrow(ValidationError);

        expect(repository.findByEmail).not.toHaveBeenCalled();
        expect(repository.create).not.toHaveBeenCalled();
    });

    test('rechaza con ValidationError cuando el email es inválido', async () => {
        const repository = createUserRepositoryMock();
        const useCase = new RegisterUserUseCase(repository);

        await expect(useCase.execute({ name: 'John Doe', email: 'johndoeexample.com' })).rejects.toThrow(ValidationError);

        expect(repository.findByEmail).not.toHaveBeenCalled();
        expect(repository.create).not.toHaveBeenCalled();
    });
});
