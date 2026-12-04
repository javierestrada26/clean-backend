import { describe, expect, test, vi } from "vitest";
import { DeleteProductUseCase } from "../../../../src/products/application/use-cases/delete-product.use-case.ts";
import { NotFoundError } from "../../../../src/shared/domain/errors/domain.errors.ts";
import type { ProductRepository } from "../../../../src/products/domain/repositories/product.repository.ts";

describe('DeleteProductUseCase', () => {

    //Doble de prueba que implementa el contrato ProductRepository, construido con vi.fn() para aislar el caso de uso de la persistencia.
    function createProductRepositoryMock() {
        return {
            create: vi.fn(),
            findAll: vi.fn(),
            findById: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
        } satisfies ProductRepository;
    }

    test('elimina el producto cuando existe', async () => {
        const repository = createProductRepositoryMock();
        repository.delete.mockResolvedValue(true);
        const useCase = new DeleteProductUseCase(repository);

        await useCase.execute('00000000-0000-4000-8000-000000000000');

        expect(repository.delete).toHaveBeenCalledTimes(1);
        expect(repository.delete).toHaveBeenCalledWith('00000000-0000-4000-8000-000000000000');
    });

    test('lanza NotFoundError cuando el producto no existe', async () => {
        const repository = createProductRepositoryMock();
        repository.delete.mockResolvedValue(false);
        const useCase = new DeleteProductUseCase(repository);

        const deletion = useCase.execute('00000000-0000-4000-8000-000000000000');

        await expect(deletion).rejects.toBeInstanceOf(NotFoundError);
        await expect(deletion).rejects.toThrow('Product with id 00000000-0000-4000-8000-000000000000 not found');
    });
});
