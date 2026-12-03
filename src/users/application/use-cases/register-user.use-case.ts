//Caso de uso de aplcicación: registra un nuevo usuario en el sistema.
//Se encarga de la lógica de negocio relacionada con el registro de usuarios, como la validación de datos y la verificación de duplicados.
//Utiliza el repositorio de usuarios para interactuar con la capa de persistencia, siguiendo el principio de inversión de dependencias.


import { ConflictError } from "../../../shared/domain/errors/domain.errors.ts";
import { User, type CreateUserData } from "../../domain/entities/user.entity.ts";
import type { UserRepository } from "../../domain/repositories/user.repository.ts";



export class RegisterUserUseCase {

    private readonly repository: UserRepository;

    constructor(repository: UserRepository) {
        this.repository = repository;
    }

    async execute(input: CreateUserData): Promise<User> {

        const user  = User.create(input);
        if(await this.repository.findByEmail(user.email)) {
            throw new ConflictError("User with this email already exists");
        }
        await this.repository.create(user);

        return user;
    }
}