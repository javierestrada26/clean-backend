import { Payment } from "../../domain/entities/payment.entity.ts";
import type { PaymentRepository } from "../../domain/repositories/payment.repository.ts";



export class InMemoryPaymentRepository implements PaymentRepository {

    private readonly paymentsById = new Map<string, Payment>();
    private readonly paymentsByReference = new Map<string, Payment>();

    async create(payment: Payment): Promise<void> {
        if (this.paymentsByReference.has(payment.reference)) {
            throw new Error(`Payment with reference ${payment.reference} already exists.`);
        }
        this.paymentsById.set(payment.id, payment);
        this.paymentsByReference.set(payment.reference, payment);

    }


    async findById(id: string): Promise<Payment | null> {
        const payment = this.paymentsById.get(id);
        return payment || null;
    }


    async findByReference(reference: string): Promise<Payment | null> {
        const payment = this.paymentsByReference.get(reference);
        return payment || null;
    }

}
