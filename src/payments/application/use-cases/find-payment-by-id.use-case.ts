//Caso de uso de aplicación: busca un pago por su identificador.
//Se encarga de la lógica de negocio relacionada con la consulta de pagos, devolviendo el pago encontrado o un error de dominio si no existe.
//Utiliza el repositorio de pagos para interactuar con la capa de persistencia, siguiendo el principio de inversión de dependencias.


import { NotFoundError } from "../../../shared/domain/errors/domain.errors.ts";
import { Payment } from "../../domain/entities/payment.entity.ts";
import type { PaymentRepository } from "../../domain/repositories/payment.repository.ts";



export class FindPaymentByIdUseCase {

    private readonly repository: PaymentRepository;

    constructor(repository: PaymentRepository) {
        this.repository = repository;
    }

    async execute(id: string): Promise<Payment> {

        const payment = await this.repository.findById(id);

        if (!payment) {
            throw new NotFoundError(`Payment with id ${id} not found`);
        }

        return payment;
    }
}
