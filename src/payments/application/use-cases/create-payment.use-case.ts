//Caso de uso de aplicación: crea un nuevo pago en el sistema.
//Se encarga de la lógica de negocio relacionada con la creación de pagos, como la validación de datos y la verificación de referencias duplicadas.
//Utiliza el repositorio de pagos para interactuar con la capa de persistencia, siguiendo el principio de inversión de dependencias.


import { ConflictError } from "../../../shared/domain/errors/domain.errors.ts";
import { Payment, type CreatePaymentData } from "../../domain/entities/payment.entity.ts";
import type { PaymentRepository } from "../../domain/repositories/payment.repository.ts";



export class CreatePaymentUseCase {

    private readonly repository: PaymentRepository;

    constructor(repository: PaymentRepository) {
        this.repository = repository;
    }

    async execute(input: CreatePaymentData): Promise<Payment> {

        const payment = Payment.create(input);
        if (await this.repository.findByReference(payment.reference)) {
            throw new ConflictError("Payment with this reference already exists");
        }
        await this.repository.create(payment);

        return payment;
    }
}
