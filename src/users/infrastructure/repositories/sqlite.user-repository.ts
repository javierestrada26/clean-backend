//Adaptador de infraestructura: implementa el contrato UserRepository del dominio sobre SQLite mediante better-sqlite3.
//La ruta se resuelve como databasePath ?? process.env.DATABASE_PATH ?? "data/clean-backend.sqlite", creando el directorio padre cuando corresponde a un archivo.

import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { User } from "../../domain/entities/user.entity.ts";
import type { PersistedUserData } from "../../domain/entities/user.entity.ts";
import type { UserRepository } from "../../domain/repositories/user.repository.ts";


const defaultDatabasePath = "data/clean-backend.sqlite";

const createUsersTableSql = `
CREATE TABLE IF NOT EXISTS users (
    id TEXT NOT NULL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('admin', 'user', 'sales'))
);
`;

const insertUserSql = `
INSERT INTO users (id, name, email, role)
VALUES (@id, @name, @email, @role)
`;

export class SqliteUserRepository implements UserRepository {

    private readonly database: Database.Database;
    private readonly selectUserByEmailStatement: Database.Statement<[string], PersistedUserData>;
    private readonly insertUserStatement: Database.Statement<[PersistedUserData], unknown>;

    constructor(databasePath?: string) {
        const resolvedPath = databasePath ?? process.env.DATABASE_PATH ?? defaultDatabasePath;

        if (resolvedPath !== ":memory:") {
            mkdirSync(dirname(resolvedPath), { recursive: true });
        }

        this.database = new Database(resolvedPath);
        this.database.exec(createUsersTableSql);
        this.selectUserByEmailStatement = this.database.prepare<[string], PersistedUserData>(
            "SELECT id, name, email, role FROM users WHERE email = ?"
        );
        this.insertUserStatement = this.database.prepare<PersistedUserData, unknown>(insertUserSql);
    }

    findById(id: string): Promise<User | null> {
        throw new Error("Method not implemented.");
    }

    async findByEmail(email: string): Promise<User | null> {
        const row = this.selectUserByEmailStatement.get(email);

        if (!row) {
            return null;
        }

        return User.fromPersistence(row);
    }

    async create(user: User): Promise<void> {
        try {
            this.insertUserStatement.run({
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            });
        } catch (error) {
            if (error instanceof Database.SqliteError && error.code === "SQLITE_CONSTRAINT_UNIQUE") {
                throw new Error(`User with email ${user.email} already exists.`);
            }

            throw error;
        }
    }

    update(user: User): Promise<void> {
        throw new Error("Method not implemented.");
    }

    delete(id: string): Promise<void> {
        throw new Error("Method not implemented.");
    }

    close(): void {
        this.database.close();
    }
}
