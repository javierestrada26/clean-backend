//Caso de uso de aplcicación: registra un nuevo usuario en el sistema.
//Se encarga de la lógica de negocio relacionada con el registro de usuarios, como la validación de datos y la verificación de duplicados.
//Utiliza el repositorio de usuarios para interactuar con la capa de persistencia, siguiendo el principio de inversión de dependencias.


import { ConflictError, NotFoundError } from "../../../shared/domain/errors/domain.errors.ts";
import { User } from "../../domain/entities/user.entity.ts";
import type { UserRepository } from "../../domain/repositories/user.repository.ts";



export class FindUserByEmailUseCase {

    private readonly repository: UserRepository;

    constructor(repository: UserRepository) {
        this.repository = repository;
    }

    async execute( email: string): Promise<User> {

        const normalizedEmail = User.normalizeEmail(email);
        const user = await this.repository.findByEmail(normalizedEmail);

        if (!user) {
            throw new NotFoundError(`User with email ${normalizedEmail} not found`);
        }

        return user;
    }
}