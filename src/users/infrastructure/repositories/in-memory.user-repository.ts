import { User } from "../../domain/entities/user.entity.ts";
import type { UserRepository } from "../../domain/repositories/user.repository.ts";



export class InMemoryUserRepository implements UserRepository {

    private readonly users = new Map<string, User>();

    findById(id: string): Promise<User | null> {
        throw new Error("Method not implemented.");
    }


    async findByEmail(email: string): Promise<User | null> {
        const user  = this.users.get(email);
        return user || null;
    }


    async create(user: User): Promise<void> {
        if(this.users.has(user.email)) {
            throw new Error(`User with email ${user.email} already exists.`);
        }
        this.users.set(user.email, user);
        
    }


    update(user: User): Promise<void> {
        throw new Error("Method not implemented.");
    }
    delete(id: string): Promise<void> {
        throw new Error("Method not implemented.");
    }


}