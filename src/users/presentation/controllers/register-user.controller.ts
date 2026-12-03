import type { RegisterUserUseCase } from "../../application/use-cases/register-user.use-case.ts";
import type { RegisterUserInput } from "../schemas/register-user.schema.ts";


export class RegisterUserController {

    private readonly registerUserUseCase: RegisterUserUseCase;

    constructor(registerUserUseCase: RegisterUserUseCase) {
        this.registerUserUseCase = registerUserUseCase;
    }


    //TODO: implement register user controller methods

    async handle(input:RegisterUserInput) {
        return this.registerUserUseCase.execute({
            name: input.name,
            email: input.email,
        });
    }
}