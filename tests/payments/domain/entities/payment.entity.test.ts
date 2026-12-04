import { describe, expect, test } from "vitest";
import { Payment } from "../../../../src/payments/domain/entities/payment.entity.ts";
import type { PaymentStatus } from "../../../../src/payments/domain/entities/payment.entity.ts";
import { ValidationError } from "../../../../src/shared/domain/errors/domain.errors.ts";

describe('Payment Entity', () => {

    test('crea un pago a partir de CreatePaymentData y recorta referencia y customerId', () => {

        const payment = Payment.create({ reference: '   ORD-001   ', amount: 1500, customerId: '   customer-1   ' });

        expect(payment).toBeInstanceOf(Payment);
        expect(payment.reference).toBe('ORD-001');
        expect(payment.amount).toBe(1500);
        expect(payment.customerId).toBe('customer-1');
    });

    test('todo pago creado empieza con estado pending', () => {

        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        expect(payment.status).toBe('pending');
    });

    test('devuelve una instancia congelada con los siete campos definidos', () => {

        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        expect(Object.isFrozen(payment)).toBe(true);
        expect(Object.keys(payment).sort()).toEqual([
            'amount',
            'createdAt',
            'customerId',
            'id',
            'reference',
            'status',
            'updatedAt'
        ]);
    });

    test('PaymentStatus admite pending, completed y failed', () => {

        const statuses: PaymentStatus[] = ['pending', 'completed', 'failed'];

        expect(statuses).toEqual(['pending', 'completed', 'failed']);
    });

    test.each([
        ['   ', 'customer-1', 1500],
        ['', 'customer-1', 1500]
    ])('rechaza la reference vacía tras trim (%j)', (reference, customerId, amount) => {
        expect(() => Payment.create({ reference, customerId, amount })).toThrow(ValidationError);
    });

    test.each([
        ['ORD-001', '   ', 1500],
        ['ORD-001', '', 1500]
    ])('rechaza el customerId vacío tras trim (%s)', (reference, customerId, amount) => {
        expect(() => Payment.create({ reference, customerId, amount })).toThrow(ValidationError);
    });

    test.each([
        [0],
        [-100],
        [Number.NaN],
        [Number.POSITIVE_INFINITY],
        [Number.NEGATIVE_INFINITY]
    ])('rechaza el amount no finito o menor o igual que cero (%s)', (amount) => {
        expect(() => Payment.create({ reference: 'ORD-001', customerId: 'customer-1', amount })).toThrow(ValidationError);
    });

    test('genera un identificador con formato UUID v4', () => {

        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        expect(payment.id).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
        );
    });

    test('asigna identificadores diferentes a dos pagos creados', () => {

        const firstPayment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });
        const secondPayment = Payment.create({ reference: 'ORD-002', amount: 2000, customerId: 'customer-2' });

        expect(firstPayment.id).not.toBe(secondPayment.id);
    });

    test('asigna la misma instancia de Date a createdAt y updatedAt', () => {

        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        expect(payment.createdAt).toBeInstanceOf(Date);
        expect(payment.updatedAt).toBe(payment.createdAt);
    });

    test('conserva las mayúsculas de la referencia, sin normalizarla', () => {

        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        expect(payment.reference).toBe('ORD-001');
    });

    const basePersistedPayment = {
        id: 'pago-existente-1',
        reference: 'ORD-001',
        amount: 1500,
        status: 'completed' as PaymentStatus,
        createdAt: new Date('2026-12-01T10:00:00.000Z'),
        updatedAt: new Date('2026-12-01T11:30:00.000Z'),
        customerId: 'customer-1',
    };

    test('fromPersistence conserva identificador, estado y fechas', () => {

        const payment = Payment.fromPersistence(basePersistedPayment);

        expect(payment).toBeInstanceOf(Payment);
        expect(payment.id).toBe('pago-existente-1');
        expect(payment.status).toBe('completed');
        expect(payment.createdAt).toBe(basePersistedPayment.createdAt);
        expect(payment.updatedAt).toBe(basePersistedPayment.updatedAt);
    });

    test('fromPersistence aplica las validaciones y recorta referencia y customerId', () => {

        const payment = Payment.fromPersistence({
            ...basePersistedPayment,
            reference: '   ORD-001   ',
            customerId: '   customer-1   ',
        });

        expect(payment.reference).toBe('ORD-001');
        expect(payment.customerId).toBe('customer-1');
        expect(payment.amount).toBe(1500);
    });

    test('fromPersistence devuelve una instancia congelada', () => {

        const payment = Payment.fromPersistence(basePersistedPayment);

        expect(Object.isFrozen(payment)).toBe(true);
    });

    test('fromPersistence rechaza fechas inválidas', () => {

        expect(() => Payment.fromPersistence({
            ...basePersistedPayment,
            createdAt: new Date('fecha-invalida'),
        })).toThrow(ValidationError);

        expect(() => Payment.fromPersistence({
            ...basePersistedPayment,
            updatedAt: new Date(Number.NaN),
        })).toThrow(ValidationError);
    });

    test.each([
        ['reference vacía tras trim', { reference: '   ' }],
        ['customerId vacío tras trim', { customerId: '' }],
        ['amount no positivo', { amount: 0 }],
    ])('fromPersistence rechaza datos persistidos inválidos: %s', (_, invalidData) => {
        expect(() => Payment.fromPersistence({ ...basePersistedPayment, ...invalidData })).toThrow(ValidationError);
    });
});
