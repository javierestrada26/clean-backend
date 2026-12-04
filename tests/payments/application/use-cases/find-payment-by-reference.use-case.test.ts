import { describe, expect, test, vi } from "vitest";
import { FindPaymentByReferenceUseCase } from "../../../../src/payments/application/use-cases/find-payment-by-reference.use-case.ts";
import { Payment } from "../../../../src/payments/domain/entities/payment.entity.ts";
import { NotFoundError } from "../../../../src/shared/domain/errors/domain.errors.ts";
import type { PaymentRepository } from "../../../../src/payments/domain/repositories/payment.repository.ts";

describe('FindPaymentByReferenceUseCase', () => {

    //Doble de prueba que implementa el contrato PaymentRepository, construido con vi.fn() para aislar el caso de uso de la persistencia.
    function createPaymentRepositoryMock() {
        return {
            create: vi.fn(),
            findById: vi.fn(),
            findByReference: vi.fn(),
        } satisfies PaymentRepository;
    }

    test('devuelve el pago cuando existe la referencia', async () => {
        const repository = createPaymentRepositoryMock();
        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });
        repository.findByReference.mockResolvedValue(payment);
        const useCase = new FindPaymentByReferenceUseCase(repository);

        const found = await useCase.execute('ORD-001');

        expect(found).toBeInstanceOf(Payment);
        expect(found).toBe(payment);
        expect(repository.findByReference).toHaveBeenCalledTimes(1);
        expect(repository.findByReference).toHaveBeenCalledWith('ORD-001');
    });

    test('lanza NotFoundError cuando el pago no existe', async () => {
        const repository = createPaymentRepositoryMock();
        repository.findByReference.mockResolvedValue(null);
        const useCase = new FindPaymentByReferenceUseCase(repository);

        const search = useCase.execute('ORD-404');

        await expect(search).rejects.toBeInstanceOf(NotFoundError);
        await expect(search).rejects.toThrow('Payment with reference ORD-404 not found');
    });

    test('busca la referencia exacta, sensible a mayúsculas y sin normalizar', async () => {
        const repository = createPaymentRepositoryMock();
        repository.findByReference.mockResolvedValue(null);
        const useCase = new FindPaymentByReferenceUseCase(repository);

        await expect(useCase.execute('ord-001')).rejects.toThrow(NotFoundError);

        expect(repository.findByReference).toHaveBeenCalledWith('ord-001');
    });
});
