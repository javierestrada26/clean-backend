import { describe, expect, test } from "vitest";
import { Payment } from "../../../../src/payments/domain/entities/payment.entity.ts";
import { InMemoryPaymentRepository } from "../../../../src/payments/infrastructure/repositories/in-memory.payment-repository.ts";

describe('InMemoryPaymentRepository', () => {

    test('devuelve null cuando el pago no existe por id', async () => {
        const repository = new InMemoryPaymentRepository();

        const found = await repository.findById('00000000-0000-4000-8000-000000000000');

        expect(found).toBeNull();
    });

    test('devuelve null cuando el pago no existe por referencia', async () => {
        const repository = new InMemoryPaymentRepository();

        const found = await repository.findByReference('ORD-001');

        expect(found).toBeNull();
    });

    test('crea un pago y lo recupera por id', async () => {
        const repository = new InMemoryPaymentRepository();
        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        await repository.create(payment);

        const found = await repository.findById(payment.id);
        expect(found).toBeInstanceOf(Payment);
        expect(found?.reference).toBe('ORD-001');
        expect(found?.amount).toBe(1500);
        expect(found?.customerId).toBe('customer-1');
    });

    test('crea un pago y lo recupera por referencia', async () => {
        const repository = new InMemoryPaymentRepository();
        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        await repository.create(payment);

        const found = await repository.findByReference('ORD-001');
        expect(found).toBeInstanceOf(Payment);
        expect(found?.id).toBe(payment.id);
    });

    test('rechaza crear dos pagos con la misma referencia', async () => {
        const repository = new InMemoryPaymentRepository();
        const firstPayment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });
        const secondPayment = Payment.create({ reference: 'ORD-001', amount: 2000, customerId: 'customer-2' });

        await repository.create(firstPayment);

        await expect(repository.create(secondPayment)).rejects.toThrow(
            new Error('Payment with reference ORD-001 already exists.')
        );
    });

    test('mantiene la referencia sensible a mayúsculas al buscar', async () => {
        const repository = new InMemoryPaymentRepository();
        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        await repository.create(payment);

        const foundByDifferentCase = await repository.findByReference('ord-001');
        expect(foundByDifferentCase).toBeNull();
    });

    test('mantiene la referencia sensible a mayúsculas al crear duplicados', async () => {
        const repository = new InMemoryPaymentRepository();
        const firstPayment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });
        const secondPayment = Payment.create({ reference: 'ord-001', amount: 2000, customerId: 'customer-2' });

        await repository.create(firstPayment);
        await repository.create(secondPayment);

        const found = await repository.findByReference('ORD-001');
        expect(found?.id).toBe(firstPayment.id);
    });
});
