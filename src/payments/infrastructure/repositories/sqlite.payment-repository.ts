//Adaptador de infraestructura: implementa el contrato PaymentRepository del dominio sobre SQLite mediante better-sqlite3.
//La ruta se resuelve como databasePath ?? process.env.DATABASE_PATH ?? "data/clean-backend.sqlite", creando el directorio padre cuando corresponde a un archivo.

import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { Payment } from "../../domain/entities/payment.entity.ts";
import type { PersistedPaymentData, PaymentStatus } from "../../domain/entities/payment.entity.ts";
import type { PaymentRepository } from "../../domain/repositories/payment.repository.ts";


const defaultDatabasePath = "data/clean-backend.sqlite";

const createPaymentsTableSql = `
CREATE TABLE IF NOT EXISTS payments (
    id TEXT NOT NULL PRIMARY KEY,
    reference TEXT NOT NULL UNIQUE,
    amount REAL NOT NULL CHECK (amount > 0),
    status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed')),
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,
    customerId TEXT NOT NULL
);
`;

const insertPaymentSql = `
INSERT INTO payments (id, reference, amount, status, createdAt, updatedAt, customerId)
VALUES (@id, @reference, @amount, @status, @createdAt, @updatedAt, @customerId)
`;

//Fila plana de SQLite: fechas como ISO 8601 (TEXT) y `status` acotado por su CHECK.
interface PaymentRow {
    id: string;
    reference: string;
    amount: number;
    status: PaymentStatus;
    createdAt: string;
    updatedAt: string;
    customerId: string;
}
function mapRowToPersistedPayment(row: PaymentRow): PersistedPaymentData {
    return {
        id: row.id,
        reference: row.reference,
        amount: row.amount,
        status: row.status,
        createdAt: new Date(row.createdAt),
        updatedAt: new Date(row.updatedAt),
        customerId: row.customerId,
    };
}

export class SqlitePaymentRepository implements PaymentRepository {

    private readonly database: Database.Database;
    private readonly selectPaymentByIdStatement: Database.Statement<[string], PaymentRow>;
    private readonly selectPaymentByReferenceStatement: Database.Statement<[string], PaymentRow>;
    private readonly insertPaymentStatement: Database.Statement<[PaymentRow], unknown>;

    constructor(databasePath?: string) {
        const resolvedPath = databasePath ?? process.env.DATABASE_PATH ?? defaultDatabasePath;

        if (resolvedPath !== ":memory:") {
            mkdirSync(dirname(resolvedPath), { recursive: true });
        }

        this.database = new Database(resolvedPath);
        this.database.exec(createPaymentsTableSql);
        this.selectPaymentByIdStatement = this.database.prepare<[string], PaymentRow>(
            "SELECT id, reference, amount, status, createdAt, updatedAt, customerId FROM payments WHERE id = ?"
        );
        this.selectPaymentByReferenceStatement = this.database.prepare<[string], PaymentRow>(
            "SELECT id, reference, amount, status, createdAt, updatedAt, customerId FROM payments WHERE reference = ?"
        );
        this.insertPaymentStatement = this.database.prepare<[PaymentRow], unknown>(insertPaymentSql);
    }

    async create(payment: Payment): Promise<void> {
        try {
            this.insertPaymentStatement.run({
                id: payment.id,
                reference: payment.reference,
                amount: payment.amount,
                status: payment.status,
                createdAt: payment.createdAt.toISOString(),
                updatedAt: payment.updatedAt.toISOString(),
                customerId: payment.customerId,
            });
        } catch (error) {
            if (error instanceof Database.SqliteError && error.code === "SQLITE_CONSTRAINT_UNIQUE") {
                throw new Error(`Payment with reference ${payment.reference} already exists.`);
            }

            throw error;
        }
    }

    async findById(id: string): Promise<Payment | null> {
        const row = this.selectPaymentByIdStatement.get(id);

        if (!row) {
            return null;
        }

        return Payment.fromPersistence(mapRowToPersistedPayment(row));
    }

    async findByReference(reference: string): Promise<Payment | null> {
        const row = this.selectPaymentByReferenceStatement.get(reference);

        if (!row) {
            return null;
        }

        return Payment.fromPersistence(mapRowToPersistedPayment(row));
    }

    close(): void {
        this.database.close();
    }
}
