import { afterEach, describe, expect, test } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Payment } from "../../../../src/payments/domain/entities/payment.entity.ts";
import type { PaymentStatus } from "../../../../src/payments/domain/entities/payment.entity.ts";
import { SqlitePaymentRepository } from "../../../../src/payments/infrastructure/repositories/sqlite.payment-repository.ts";

describe('SqlitePaymentRepository', () => {

    const openRepositories: SqlitePaymentRepository[] = [];
    const temporaryDirectories: string[] = [];

    function createRepository(databasePath?: string): SqlitePaymentRepository {
        const repository = new SqlitePaymentRepository(databasePath);
        openRepositories.push(repository);
        return repository;
    }

    function createTemporaryDirectory(): string {
        const directory = mkdtempSync(join(tmpdir(), "clean-backend-payments-"));
        temporaryDirectories.push(directory);
        return directory;
    }

    afterEach(() => {
        while (openRepositories.length > 0) {
            openRepositories.pop()?.close();
        }

        for (const directory of temporaryDirectories.splice(0)) {
            rmSync(directory, { recursive: true, force: true });
        }
    });

    const basePersistedPayment = {
        reference: 'ORD-001',
        amount: 1500,
        status: 'completed' as PaymentStatus,
        createdAt: new Date('2026-12-01T10:00:00.000Z'),
        updatedAt: new Date('2026-12-01T11:30:00.000Z'),
        customerId: 'customer-1',
    };

    test('devuelve null cuando el pago no existe por id ni por referencia', async () => {
        const repository = createRepository(":memory:");

        expect(await repository.findById('pago-fantasma')).toBeNull();
        expect(await repository.findByReference('ORD-FANTASMA')).toBeNull();
    });

    test('crea un pago y lo recupera por id y por referencia', async () => {
        const repository = createRepository(":memory:");
        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        await repository.create(payment);

        const foundById = await repository.findById(payment.id);
        expect(foundById).toBeInstanceOf(Payment);
        expect(foundById?.id).toBe(payment.id);
        expect(foundById?.reference).toBe('ORD-001');
        expect(foundById?.amount).toBe(1500);
        expect(foundById?.status).toBe('pending');
        expect(foundById?.customerId).toBe('customer-1');

        const foundByReference = await repository.findByReference('ORD-001');
        expect(foundByReference).toBeInstanceOf(Payment);
        expect(foundByReference?.id).toBe(payment.id);
        expect(foundByReference?.reference).toBe('ORD-001');
    });

    test('las fechas recuperadas representan exactamente los instantes persistidos', async () => {
        const repository = createRepository(":memory:");
        const payment = Payment.fromPersistence({ id: 'pago-1', ...basePersistedPayment });

        await repository.create(payment);

        const found = await repository.findById('pago-1');
        expect(found?.createdAt.getTime()).toBe(basePersistedPayment.createdAt.getTime());
        expect(found?.updatedAt.getTime()).toBe(basePersistedPayment.updatedAt.getTime());
    });

    test('conserva el estado del pago persistido', async () => {
        const repository = createRepository(":memory:");
        const payment = Payment.fromPersistence({ id: 'pago-1', ...basePersistedPayment });

        await repository.create(payment);

        const found = await repository.findById('pago-1');
        expect(found?.status).toBe('completed');
    });

    test('distingue mayúsculas al buscar por referencia', async () => {
        const repository = createRepository(":memory:");
        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        await repository.create(payment);

        expect(await repository.findByReference('ord-001')).toBeNull();
        expect(await repository.findByReference('ORD-001')).toBeInstanceOf(Payment);
    });

    test('permite coexistir referencias que solo difieren en mayúsculas', async () => {
        const repository = createRepository(":memory:");
        const first = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });
        const second = Payment.create({ reference: 'ord-001', amount: 2000, customerId: 'customer-2' });

        await repository.create(first);
        await repository.create(second);

        const foundFirst = await repository.findByReference('ORD-001');
        const foundSecond = await repository.findByReference('ord-001');

        expect(foundFirst?.id).toBe(first.id);
        expect(foundSecond?.id).toBe(second.id);
    });

    test('rechaza crear dos veces un pago con la misma referencia', async () => {
        const repository = createRepository(":memory:");
        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });
        const duplicate = Payment.create({ reference: 'ORD-001', amount: 2000, customerId: 'customer-2' });

        await repository.create(payment);

        await expect(repository.create(duplicate)).rejects.toThrow(
            new Error('Payment with reference ORD-001 already exists.')
        );
    });

    test('crea el directorio padre cuando la ruta es un archivo y no existe', async () => {
        const temporaryDirectory = createTemporaryDirectory();
        const databasePath = join(temporaryDirectory, "nested", "payments.sqlite");
        const repository = createRepository(databasePath);
        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        await repository.create(payment);

        const found = await repository.findById(payment.id);
        expect(found).toBeInstanceOf(Payment);
        expect(found?.id).toBe(payment.id);
    });

    test('un pago sigue disponible al cerrar la instancia y abrir otra sobre el mismo archivo', async () => {
        const databasePath = join(createTemporaryDirectory(), "payments.sqlite");
        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        const firstRepository = createRepository(databasePath);
        await firstRepository.create(payment);
        firstRepository.close();

        const secondRepository = createRepository(databasePath);
        const found = await secondRepository.findByReference('ORD-001');

        expect(found).toBeInstanceOf(Payment);
        expect(found?.id).toBe(payment.id);
        expect(found?.reference).toBe('ORD-001');
        expect(found?.amount).toBe(1500);
        expect(found?.status).toBe('pending');
        expect(found?.customerId).toBe('customer-1');
        expect(found?.createdAt.getTime()).toBe(payment.createdAt.getTime());
        expect(found?.updatedAt.getTime()).toBe(payment.updatedAt.getTime());
    });

    test('deja propagar los errores que no son un duplicado de referencia', async () => {
        const repository = createRepository(":memory:");
        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        repository.close();

        await expect(repository.create(payment)).rejects.toThrow('The database connection is not open');
        await expect(repository.create(payment)).rejects.not.toThrow(
            new Error('Payment with reference ORD-001 already exists.')
        );
    });
});
