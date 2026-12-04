import { describe, expect, test, vi } from "vitest";
import { FindProductByIdUseCase } from "../../../../src/products/application/use-cases/find-product-by-id.use-case.ts";
import { Product } from "../../../../src/products/domain/entities/product.entity.ts";
import { NotFoundError } from "../../../../src/shared/domain/errors/domain.errors.ts";
import type { ProductRepository } from "../../../../src/products/domain/repositories/product.repository.ts";

describe('FindProductByIdUseCase', () => {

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

    test('devuelve el producto cuando existe el identificador', async () => {
        const repository = createProductRepositoryMock();
        const product = Product.create({
            name: 'Camiseta de algodón',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
        });
        repository.findById.mockResolvedValue(product);
        const useCase = new FindProductByIdUseCase(repository);

        const found = await useCase.execute(product.id);

        expect(found).toBeInstanceOf(Product);
        expect(found).toBe(product);
        expect(repository.findById).toHaveBeenCalledTimes(1);
        expect(repository.findById).toHaveBeenCalledWith(product.id);
    });

    test('lanza NotFoundError cuando el producto no existe', async () => {
        const repository = createProductRepositoryMock();
        repository.findById.mockResolvedValue(null);
        const useCase = new FindProductByIdUseCase(repository);

        const search = useCase.execute('00000000-0000-4000-8000-000000000000');

        await expect(search).rejects.toBeInstanceOf(NotFoundError);
        await expect(search).rejects.toThrow('Product with id 00000000-0000-4000-8000-000000000000 not found');
    });
});
