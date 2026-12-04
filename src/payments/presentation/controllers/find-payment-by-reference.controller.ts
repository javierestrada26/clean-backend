import type { FindPaymentByReferenceUseCase } from "../../application/use-cases/find-payment-by-reference.use-case.ts";


export class FindPaymentByReferenceController {

    private readonly findPaymentByReferenceUseCase: FindPaymentByReferenceUseCase;

    constructor(findPaymentByReferenceUseCase: FindPaymentByReferenceUseCase) {
        this.findPaymentByReferenceUseCase = findPaymentByReferenceUseCase;
    }

    async handle(reference: string) {
        return this.findPaymentByReferenceUseCase.execute(reference);
    }
}
