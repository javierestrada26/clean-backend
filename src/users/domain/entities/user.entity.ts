import { ValidationError } from "../../../shared/domain/errors/domain.errors.ts";


const userRoles = ["admin", "user", "sales"] as const;
export type UserRole = (typeof userRoles)[number];

export interface CreateUserData {
    name: string;
    email: string;
    role?: UserRole;
}

export interface PersistedUserData {
    id: string;
    name: string;
    email: string;
    role: UserRole;
}

export class User {
    readonly id: string;
    readonly name: string
    readonly email: string;
    readonly role: UserRole;

    private constructor(user:{ id: string, name: string, email: string, role: UserRole}) {
        this.id = user.id;
        this.name = user.name;
        this.email = user.email;
        this.role = user.role;

        Object.freeze(this);
    }

    static create(input: CreateUserData): User {

        const cleanName = input.name.trim();
        const cleanEmail = User.normalizeEmail(input.email);
        const role = input.role || "user";

        if (!cleanName) {
            throw new ValidationError("Name is  required");
        }
        
        if(!userRoles.includes(role)){
            throw new ValidationError(`Role must be one of the following: ${userRoles.join(", ")}`);
        }
        
        if (!cleanEmail.includes("@")) {
            throw new ValidationError("Email has to be a valid email address");
        }

        return new User({
            id: globalThis.crypto.randomUUID(),
            name: cleanName,
            email: cleanEmail,
            role: role
        });
    }

    static fromPersistence(input: PersistedUserData): User {

        const cleanName = input.name.trim();
        const cleanEmail = User.normalizeEmail(input.email);
        const role = input.role;

        if (!cleanName) {
            throw new ValidationError("Name is  required");
        }
        
        if(!userRoles.includes(role)){
            throw new ValidationError(`Role must be one of the following: ${userRoles.join(", ")}`);
        }
        
        if (!cleanEmail.includes("@")) {
            throw new ValidationError("Email has to be a valid email address");
        }

        return new User({
            id: input.id,
            name: cleanName,
            email: cleanEmail,
            role: role
        });
    }


    static normalizeEmail(email: string){
        return email.trim().toLowerCase();
    }
}