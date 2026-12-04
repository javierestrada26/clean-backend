import { describe, expect, test, vi } from "vitest";
import { CreateProductUseCase } from "../../../../src/products/application/use-cases/create-product.use-case.ts";
import { Product } from "../../../../src/products/domain/entities/product.entity.ts";
import { ValidationError } from "../../../../src/shared/domain/errors/domain.errors.ts";
import type { ProductRepository } from "../../../../src/products/domain/repositories/product.repository.ts";

describe('CreateProductUseCase', () => {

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

    const baseProductData = {
        name: 'Camiseta de algodón',
        price: 1500,
        stock: 10,
        description: 'Camiseta de algodón orgánico',
        category: 'ropa',
    };

    test('crea un producto y devuelve el producto creado', async () => {
        const repository = createProductRepositoryMock();
        const useCase = new CreateProductUseCase(repository);

        const product = await useCase.execute({
            ...baseProductData,
            name: '   Camiseta de algodón   ',
            images: ['https://example.com/camiseta.png'],
        });

        expect(product).toBeInstanceOf(Product);
        expect(product.name).toBe('Camiseta de algodón');
        expect(product.price).toBe(1500);
        expect(product.stock).toBe(10);
        expect(product.description).toBe('Camiseta de algodón orgánico');
        expect(product.category).toBe('ropa');
        expect(product.images).toEqual(['https://example.com/camiseta.png']);
        expect(repository.create).toHaveBeenCalledTimes(1);
        expect(repository.create).toHaveBeenCalledWith(product);
    });

    test('usa una lista de imágenes vacía cuando no se envía el campo', async () => {
        const repository = createProductRepositoryMock();
        const useCase = new CreateProductUseCase(repository);

        const product = await useCase.execute(baseProductData);

        expect(product.images).toEqual([]);
        expect(repository.create).toHaveBeenCalledWith(product);
    });

    test('rechaza con ValidationError cuando el nombre está vacío', async () => {
        const repository = createProductRepositoryMock();
        const useCase = new CreateProductUseCase(repository);

        await expect(useCase.execute({ ...baseProductData, name: '   ' })).rejects.toThrow(ValidationError);

        expect(repository.create).not.toHaveBeenCalled();
    });

    test.each([
        [0],
        [-100],
        [Number.NaN],
        [Number.POSITIVE_INFINITY]
    ])('rechaza con ValidationError cuando el price no es válido (%s)', async (price) => {
        const repository = createProductRepositoryMock();
        const useCase = new CreateProductUseCase(repository);

        await expect(useCase.execute({ ...baseProductData, price })).rejects.toThrow(ValidationError);

        expect(repository.create).not.toHaveBeenCalled();
    });

    test.each([
        [-1],
        [1.5]
    ])('rechaza con ValidationError cuando el stock no es válido (%s)', async (stock) => {
        const repository = createProductRepositoryMock();
        const useCase = new CreateProductUseCase(repository);

        await expect(useCase.execute({ ...baseProductData, stock })).rejects.toThrow(ValidationError);

        expect(repository.create).not.toHaveBeenCalled();
    });

    test('rechaza con ValidationError cuando la descripción está vacía', async () => {
        const repository = createProductRepositoryMock();
        const useCase = new CreateProductUseCase(repository);

        await expect(useCase.execute({ ...baseProductData, description: '' })).rejects.toThrow(ValidationError);

        expect(repository.create).not.toHaveBeenCalled();
    });

    test('rechaza con ValidationError cuando la categoría está vacía', async () => {
        const repository = createProductRepositoryMock();
        const useCase = new CreateProductUseCase(repository);

        await expect(useCase.execute({ ...baseProductData, category: '   ' })).rejects.toThrow(ValidationError);

        expect(repository.create).not.toHaveBeenCalled();
    });
});
