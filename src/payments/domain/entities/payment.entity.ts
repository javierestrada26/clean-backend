import { ValidationError } from "../../../shared/domain/errors/domain.errors.ts";


const paymentStatuses = ["pending", "completed", "failed"] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];

export interface CreatePaymentData {
    reference: string;
    amount: number;
    customerId: string;
}

export interface PersistedPaymentData {
    id: string;
    reference: string;
    amount: number;
    status: PaymentStatus;
    createdAt: Date;
    updatedAt: Date;
    customerId: string;
}

export class Payment {
    readonly id: string;
    readonly reference: string;
    readonly amount: number;
    readonly status: PaymentStatus;
    readonly createdAt: Date;
    readonly updatedAt: Date;
    readonly customerId: string;

    private constructor(payment: {
        id: string;
        reference: string;
        amount: number;
        status: PaymentStatus;
        createdAt: Date;
        updatedAt: Date;
        customerId: string;
    }) {
        this.id = payment.id;
        this.reference = payment.reference;
        this.amount = payment.amount;
        this.status = payment.status;
        this.createdAt = payment.createdAt;
        this.updatedAt = payment.updatedAt;
        this.customerId = payment.customerId;

        Object.freeze(this);
    }

    static create(input: CreatePaymentData): Payment {

        const cleanReference = input.reference.trim();
        const cleanCustomerId = input.customerId.trim();

        if (!cleanReference) {
            throw new ValidationError("Reference is required");
        }

        if (!cleanCustomerId) {
            throw new ValidationError("Customer id is required");
        }

        if (!Number.isFinite(input.amount) || input.amount <= 0) {
            throw new ValidationError("Amount must be a finite number greater than zero");
        }

        const now = new Date();

        return new Payment({
            id: globalThis.crypto.randomUUID(),
            reference: cleanReference,
            amount: input.amount,
            status: "pending",
            createdAt: now,
            updatedAt: now,
            customerId: cleanCustomerId
        });
    }

    static fromPersistence(input: PersistedPaymentData): Payment {

        const cleanReference = input.reference.trim();
        const cleanCustomerId = input.customerId.trim();

        if (!cleanReference) {
            throw new ValidationError("Reference is required");
        }

        if (!cleanCustomerId) {
            throw new ValidationError("Customer id is required");
        }

        if (!Number.isFinite(input.amount) || input.amount <= 0) {
            throw new ValidationError("Amount must be a finite number greater than zero");
        }

        if (Number.isNaN(input.createdAt.getTime())) {
            throw new ValidationError("CreatedAt must be a valid date");
        }

        if (Number.isNaN(input.updatedAt.getTime())) {
            throw new ValidationError("UpdatedAt must be a valid date");
        }

        return new Payment({
            id: input.id,
            reference: cleanReference,
            amount: input.amount,
            status: input.status,
            createdAt: input.createdAt,
            updatedAt: input.updatedAt,
            customerId: cleanCustomerId
        });
    }
}
