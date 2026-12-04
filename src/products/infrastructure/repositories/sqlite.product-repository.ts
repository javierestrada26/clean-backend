//Adaptador de infraestructura: implementa el contrato ProductRepository del dominio sobre SQLite mediante better-sqlite3.
//La ruta se resuelve como databasePath ?? process.env.DATABASE_PATH ?? "data/clean-backend.sqlite", creando el directorio padre cuando corresponde a un archivo.

import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { Product } from "../../domain/entities/product.entity.ts";
import type { PersistedProductData } from "../../domain/entities/product.entity.ts";
import type { ProductRepository } from "../../domain/repositories/product.repository.ts";


const defaultDatabasePath = "data/clean-backend.sqlite";

const createProductsTableSql = `
CREATE TABLE IF NOT EXISTS products (
    id TEXT NOT NULL PRIMARY KEY,
    name TEXT NOT NULL,
    price REAL NOT NULL CHECK (price > 0),
    stock INTEGER NOT NULL CHECK (stock >= 0 AND stock = ROUND(stock)),
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    images TEXT NOT NULL
);
`;

const insertProductSql = `
INSERT INTO products (id, name, price, stock, description, category, images)
VALUES (@id, @name, @price, @stock, @description, @category, @images)
`;

const updateProductSql = `
UPDATE products
SET name = @name, price = @price, stock = @stock, description = @description, category = @category, images = @images
WHERE id = @id
`;

//Forma plana que cruza el límite de SQLite: `images` serializado como JSON.
interface ProductRow {
    id: string;
    name: string;
    price: number;
    stock: number;
    description: string;
    category: string;
    images: string;
}

function mapRowToPersistedProduct(row: ProductRow): PersistedProductData {
    return {
        id: row.id,
        name: row.name,
        price: row.price,
        stock: row.stock,
        description: row.description,
        category: row.category,
        images: JSON.parse(row.images),
    };
}

export class SqliteProductRepository implements ProductRepository {

    private readonly database: Database.Database;
    private readonly selectProductByIdStatement: Database.Statement<[string], ProductRow>;
    private readonly selectAllProductsStatement: Database.Statement<[], ProductRow>;
    private readonly insertProductStatement: Database.Statement<[ProductRow], unknown>;
    private readonly updateProductStatement: Database.Statement<[ProductRow], unknown>;
    private readonly deleteProductStatement: Database.Statement<[string], unknown>;

    constructor(databasePath?: string) {
        const resolvedPath = databasePath ?? process.env.DATABASE_PATH ?? defaultDatabasePath;

        if (resolvedPath !== ":memory:") {
            mkdirSync(dirname(resolvedPath), { recursive: true });
        }

        this.database = new Database(resolvedPath);
        this.database.exec(createProductsTableSql);
        this.selectProductByIdStatement = this.database.prepare<[string], ProductRow>(
            "SELECT id, name, price, stock, description, category, images FROM products WHERE id = ?"
        );
        this.selectAllProductsStatement = this.database.prepare<[], ProductRow>(
            "SELECT id, name, price, stock, description, category, images FROM products ORDER BY rowid"
        );
        this.insertProductStatement = this.database.prepare<[ProductRow], unknown>(insertProductSql);
        this.updateProductStatement = this.database.prepare<[ProductRow], unknown>(updateProductSql);
        this.deleteProductStatement = this.database.prepare<[string], unknown>(
            "DELETE FROM products WHERE id = ?"
        );
    }

    async create(product: Product): Promise<void> {
        try {
            this.insertProductStatement.run({
                id: product.id,
                name: product.name,
                price: product.price,
                stock: product.stock,
                description: product.description,
                category: product.category,
                images: JSON.stringify(product.images),
            });
        } catch (error) {
            if (error instanceof Database.SqliteError && error.code === "SQLITE_CONSTRAINT_PRIMARYKEY") {
                throw new Error(`Product with id ${product.id} already exists.`);
            }

            throw error;
        }
    }

    async findAll(): Promise<Product[]> {
        const rows = this.selectAllProductsStatement.all();
        return rows.map((row) => Product.fromPersistence(mapRowToPersistedProduct(row)));
    }

    async findById(id: string): Promise<Product | null> {
        const row = this.selectProductByIdStatement.get(id);

        if (!row) {
            return null;
        }

        return Product.fromPersistence(mapRowToPersistedProduct(row));
    }

    async update(product: Product): Promise<void> {
        const result = this.updateProductStatement.run({
            id: product.id,
            name: product.name,
            price: product.price,
            stock: product.stock,
            description: product.description,
            category: product.category,
            images: JSON.stringify(product.images),
        });

        if (result.changes === 0) {
            throw new Error(`Product with id ${product.id} does not exist.`);
        }
    }

    async delete(id: string): Promise<boolean> {
        const result = this.deleteProductStatement.run(id);
        return result.changes === 1;
    }

    close(): void {
        this.database.close();
    }
}
