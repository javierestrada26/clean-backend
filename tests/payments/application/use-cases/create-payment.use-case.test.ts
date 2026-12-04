import { describe, expect, test, vi } from "vitest";
import { CreatePaymentUseCase } from "../../../../src/payments/application/use-cases/create-payment.use-case.ts";
import { Payment } from "../../../../src/payments/domain/entities/payment.entity.ts";
import { ConflictError, ValidationError } from "../../../../src/shared/domain/errors/domain.errors.ts";
import type { PaymentRepository } from "../../../../src/payments/domain/repositories/payment.repository.ts";

describe('CreatePaymentUseCase', () => {

    //Doble de prueba que implementa el contrato PaymentRepository, construido con vi.fn() para aislar el caso de uso de la persistencia.
    function createPaymentRepositoryMock() {
        return {
            create: vi.fn(),
            findById: vi.fn(),
            findByReference: vi.fn(),
        } satisfies PaymentRepository;
    }

    test('crea un pago y devuelve el pago creado', async () => {
        const repository = createPaymentRepositoryMock();
        repository.findByReference.mockResolvedValue(null);
        const useCase = new CreatePaymentUseCase(repository);

        const payment = await useCase.execute({ reference: '   ORD-001   ', amount: 1500, customerId: '   customer-1   ' });

        expect(payment).toBeInstanceOf(Payment);
        expect(payment.reference).toBe('ORD-001');
        expect(payment.amount).toBe(1500);
        expect(payment.customerId).toBe('customer-1');
        expect(payment.status).toBe('pending');
        expect(repository.findByReference).toHaveBeenCalledWith('ORD-001');
        expect(repository.create).toHaveBeenCalledTimes(1);
        expect(repository.create).toHaveBeenCalledWith(payment);
    });

    test('rechaza con ConflictError cuando la referencia ya existe', async () => {
        const repository = createPaymentRepositoryMock();
        const existingPayment = Payment.create({ reference: 'ORD-001', amount: 2000, customerId: 'customer-2' });
        repository.findByReference.mockResolvedValue(existingPayment);
        const useCase = new CreatePaymentUseCase(repository);

        const creation = useCase.execute({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });

        await expect(creation).rejects.toBeInstanceOf(ConflictError);
        await expect(creation).rejects.toThrow('Payment with this reference already exists');

        expect(repository.create).not.toHaveBeenCalled();
    });

    test('rechaza con ValidationError cuando la referencia está vacía', async () => {
        const repository = createPaymentRepositoryMock();
        const useCase = new CreatePaymentUseCase(repository);

        await expect(useCase.execute({ reference: '   ', amount: 1500, customerId: 'customer-1' })).rejects.toThrow(ValidationError);

        expect(repository.findByReference).not.toHaveBeenCalled();
        expect(repository.create).not.toHaveBeenCalled();
    });

    test('rechaza con ValidationError cuando el customerId está vacío', async () => {
        const repository = createPaymentRepositoryMock();
        const useCase = new CreatePaymentUseCase(repository);

        await expect(useCase.execute({ reference: 'ORD-001', amount: 1500, customerId: '' })).rejects.toThrow(ValidationError);

        expect(repository.findByReference).not.toHaveBeenCalled();
        expect(repository.create).not.toHaveBeenCalled();
    });

    test.each([
        [0],
        [-100],
        [Number.NaN],
        [Number.POSITIVE_INFINITY]
    ])('rechaza con ValidationError cuando el amount no es válido (%s)', async (amount) => {
        const repository = createPaymentRepositoryMock();
        const useCase = new CreatePaymentUseCase(repository);

        await expect(useCase.execute({ reference: 'ORD-001', amount, customerId: 'customer-1' })).rejects.toThrow(ValidationError);

        expect(repository.findByReference).not.toHaveBeenCalled();
        expect(repository.create).not.toHaveBeenCalled();
    });
});
