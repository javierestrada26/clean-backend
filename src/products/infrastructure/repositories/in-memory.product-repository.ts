import { Product } from "../../domain/entities/product.entity.ts";
import type { ProductRepository } from "../../domain/repositories/product.repository.ts";



export class InMemoryProductRepository implements ProductRepository {

    private readonly productsById = new Map<string, Product>();

    async create(product: Product): Promise<void> {
        if (this.productsById.has(product.id)) {
            throw new Error(`Product with id ${product.id} already exists.`);
        }
        this.productsById.set(product.id, product);
    }


    async findAll(): Promise<Product[]> {
        return [...this.productsById.values()];
    }


    async findById(id: string): Promise<Product | null> {
        const product = this.productsById.get(id);
        return product || null;
    }


    async update(product: Product): Promise<void> {
        if (!this.productsById.has(product.id)) {
            throw new Error(`Product with id ${product.id} does not exist.`);
        }
        this.productsById.set(product.id, product);
    }


    async delete(id: string): Promise<boolean> {
        return this.productsById.delete(id);
    }
}
