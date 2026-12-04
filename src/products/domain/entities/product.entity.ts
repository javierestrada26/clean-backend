import { ValidationError } from "../../../shared/domain/errors/domain.errors.ts";

export interface CreateProductData {
    name: string;
    price: number;
    stock: number;
    description: string;
    category: string;
    images?: string[];
}

export interface UpdateProductData {
    name?: string;
    price?: number;
    stock?: number;
    description?: string;
    category?: string;
    images?: string[];
}

export interface PersistedProductData {
    id: string;
    name: string;
    price: number;
    stock: number;
    description: string;
    category: string;
    images: string[];
}

export class Product {
    readonly id: string;
    readonly name: string;
    readonly price: number;
    readonly stock: number;
    readonly description: string;
    readonly category: string;
    readonly images: readonly string[];

    private constructor(product: {
        id: string;
        name: string;
        price: number;
        stock: number;
        description: string;
        category: string;
        images: readonly string[];
    }) {
        this.id = product.id;
        this.name = product.name;
        this.price = product.price;
        this.stock = product.stock;
        this.description = product.description;
        this.category = product.category;
        this.images = Object.freeze([...product.images]);

        Object.freeze(this);
    }

    static create(input: CreateProductData): Product {
        return new Product({
            id: globalThis.crypto.randomUUID(),
            name: validateName(input.name),
            price: validatePrice(input.price),
            stock: validateStock(input.stock),
            description: validateRequiredText(input.description, "Description is required"),
            category: validateRequiredText(input.category, "Category is required"),
            images: validateImages(input.images ?? []),
        });
    }

    static fromPersistence(input: PersistedProductData): Product {
        return new Product({
            id: input.id,
            name: validateName(input.name),
            price: validatePrice(input.price),
            stock: validateStock(input.stock),
            description: validateRequiredText(input.description, "Description is required"),
            category: validateRequiredText(input.category, "Category is required"),
            images: validateImages(input.images),
        });
    }

    update(input: UpdateProductData): Product {
        return new Product({
            id: this.id,
            name: input.name === undefined ? this.name : validateName(input.name),
            price: input.price === undefined ? this.price : validatePrice(input.price),
            stock: input.stock === undefined ? this.stock : validateStock(input.stock),
            description: input.description === undefined ? this.description : validateRequiredText(input.description, "Description is required"),
            category: input.category === undefined ? this.category : validateRequiredText(input.category, "Category is required"),
            images: input.images === undefined ? this.images : validateImages(input.images),
        });
    }
}

function validateName(name: string): string {
    const cleanName = name.trim();
    if (!cleanName) {
        throw new ValidationError("Name is required");
    }
    return cleanName;
}

function validatePrice(price: number): number {
    if (!Number.isFinite(price) || price <= 0) {
        throw new ValidationError("Price must be a finite number greater than zero");
    }
    return price;
}

function validateStock(stock: number): number {
    if (!Number.isInteger(stock) || stock < 0) {
        throw new ValidationError("Stock must be an integer greater than or equal to zero");
    }
    return stock;
}

function validateRequiredText(value: string, message: string): string {
    const cleanValue = value.trim();
    if (!cleanValue) {
        throw new ValidationError(message);
    }
    return cleanValue;
}

function validateImages(images: string[]): string[] {
    return images.map((image) => {
        const cleanImage = image.trim();
        if (!cleanImage) {
            throw new ValidationError("Images must be non-empty URLs");
        }
        return cleanImage;
    });
}
