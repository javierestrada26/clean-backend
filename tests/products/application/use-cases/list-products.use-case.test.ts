import { describe, expect, test, vi } from "vitest";
import { ListProductsUseCase } from "../../../../src/products/application/use-cases/list-products.use-case.ts";
import { Product } from "../../../../src/products/domain/entities/product.entity.ts";
import type { ProductRepository } from "../../../../src/products/domain/repositories/product.repository.ts";

describe('ListProductsUseCase', () => {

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

    test('devuelve todos los productos del repositorio', async () => {
        const repository = createProductRepositoryMock();
        const firstProduct = Product.create({
            name: 'Camiseta de algodón',
            price: 1500,
            stock: 10,
            description: 'Camiseta de algodón orgánico',
            category: 'ropa',
        });
        const secondProduct = Product.create({
            name: 'Pantalón de mezclilla',
            price: 2500,
            stock: 5,
            description: 'Pantalón de mezclilla clásico',
            category: 'ropa',
        });
        repository.findAll.mockResolvedValue([firstProduct, secondProduct]);
        const useCase = new ListProductsUseCase(repository);

        const products = await useCase.execute();

        expect(products).toEqual([firstProduct, secondProduct]);
        expect(repository.findAll).toHaveBeenCalledTimes(1);
    });

    test('devuelve una lista vacía cuando no hay productos', async () => {
        const repository = createProductRepositoryMock();
        repository.findAll.mockResolvedValue([]);
        const useCase = new ListProductsUseCase(repository);

        const products = await useCase.execute();

        expect(products).toEqual([]);
    });
});
