import { describe, expect, test, vi } from "vitest";
import { UpdateProductUseCase } from "../../../../src/products/application/use-cases/update-product.use-case.ts";
import { Product } from "../../../../src/products/domain/entities/product.entity.ts";
import { NotFoundError, ValidationError } from "../../../../src/shared/domain/errors/domain.errors.ts";
import type { ProductRepository } from "../../../../src/products/domain/repositories/product.repository.ts";

describe('UpdateProductUseCase', () => {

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

    function createExistingProduct() {
        return Product.create({
            name: 'Camiseta de algodón',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
            images: ['https://example.com/camiseta.png'],
        });
    }

    test('actualiza un producto existente y devuelve el producto actualizado', async () => {
        const repository = createProductRepositoryMock();
        const existingProduct = createExistingProduct();
        repository.findById.mockResolvedValue(existingProduct);
        const useCase = new UpdateProductUseCase(repository);

        const updatedProduct = await useCase.execute(existingProduct.id, { price: 2000, stock: 3 });

        expect(updatedProduct).toBeInstanceOf(Product);
        expect(updatedProduct.id).toBe(existingProduct.id);
        expect(updatedProduct.name).toBe(existingProduct.name);
        expect(updatedProduct.price).toBe(2000);
        expect(updatedProduct.stock).toBe(3);
        expect(updatedProduct.description).toBe(existingProduct.description);
        expect(updatedProduct.category).toBe(existingProduct.category);
        expect(updatedProduct.images).toEqual(['https://example.com/camiseta.png']);
        expect(repository.update).toHaveBeenCalledTimes(1);
        expect(repository.update).toHaveBeenCalledWith(updatedProduct);
    });

    test('reemplaza la lista completa de imágenes al actualizarlas', async () => {
        const repository = createProductRepositoryMock();
        const existingProduct = createExistingProduct();
        repository.findById.mockResolvedValue(existingProduct);
        const useCase = new UpdateProductUseCase(repository);

        const updatedProduct = await useCase.execute(existingProduct.id, {
            images: ['https://example.com/camiseta-nueva.png'],
        });

        expect(updatedProduct.images).toEqual(['https://example.com/camiseta-nueva.png']);
        expect(repository.update).toHaveBeenCalledWith(updatedProduct);
    });

    test('lanza NotFoundError cuando el producto no existe', async () => {
        const repository = createProductRepositoryMock();
        repository.findById.mockResolvedValue(null);
        const useCase = new UpdateProductUseCase(repository);

        const update = useCase.execute('00000000-0000-4000-8000-000000000000', { price: 2000 });

        await expect(update).rejects.toBeInstanceOf(NotFoundError);
        await expect(update).rejects.toThrow('Product with id 00000000-0000-4000-8000-000000000000 not found');

        expect(repository.update).not.toHaveBeenCalled();
    });

    test('rechaza con ValidationError cuando el cambio es inválido', async () => {
        const repository = createProductRepositoryMock();
        const existingProduct = createExistingProduct();
        repository.findById.mockResolvedValue(existingProduct);
        const useCase = new UpdateProductUseCase(repository);

        await expect(useCase.execute(existingProduct.id, { price: 0 })).rejects.toThrow(ValidationError);

        expect(repository.update).not.toHaveBeenCalled();
    });
});
