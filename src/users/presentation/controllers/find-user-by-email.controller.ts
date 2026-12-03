import type { FindUserByEmailUseCase } from "../../application/use-cases/find-user-by-email.use-case.ts";



export class FindUserByEmailController {

    private readonly findUserByEmailUseCase: FindUserByEmailUseCase;

    constructor(findUserByEmailUseCase: FindUserByEmailUseCase) {
        this.findUserByEmailUseCase = findUserByEmailUseCase;
    }


    //TODO: implement find user by email controller methods

    async handle(input:string) {
        return this.findUserByEmailUseCase.execute(
            input
        );
    }
}