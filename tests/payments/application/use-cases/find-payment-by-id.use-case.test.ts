import { describe, expect, test, vi } from "vitest";
import { FindPaymentByIdUseCase } from "../../../../src/payments/application/use-cases/find-payment-by-id.use-case.ts";
import { Payment } from "../../../../src/payments/domain/entities/payment.entity.ts";
import { NotFoundError } from "../../../../src/shared/domain/errors/domain.errors.ts";
import type { PaymentRepository } from "../../../../src/payments/domain/repositories/payment.repository.ts";

describe('FindPaymentByIdUseCase', () => {

    //Doble de prueba que implementa el contrato PaymentRepository, construido con vi.fn() para aislar el caso de uso de la persistencia.
    function createPaymentRepositoryMock() {
        return {
            create: vi.fn(),
            findById: vi.fn(),
            findByReference: vi.fn(),
        } satisfies PaymentRepository;
    }

    test('devuelve el pago cuando existe el identificador', async () => {
        const repository = createPaymentRepositoryMock();
        const payment = Payment.create({ reference: 'ORD-001', amount: 1500, customerId: 'customer-1' });
        repository.findById.mockResolvedValue(payment);
        const useCase = new FindPaymentByIdUseCase(repository);

        const found = await useCase.execute(payment.id);

        expect(found).toBeInstanceOf(Payment);
        expect(found).toBe(payment);
        expect(repository.findById).toHaveBeenCalledTimes(1);
        expect(repository.findById).toHaveBeenCalledWith(payment.id);
    });

    test('lanza NotFoundError cuando el pago no existe', async () => {
        const repository = createPaymentRepositoryMock();
        repository.findById.mockResolvedValue(null);
        const useCase = new FindPaymentByIdUseCase(repository);

        const search = useCase.execute('00000000-0000-4000-8000-000000000000');

        await expect(search).rejects.toBeInstanceOf(NotFoundError);
        await expect(search).rejects.toThrow('Payment with id 00000000-0000-4000-8000-000000000000 not found');
    });
});
