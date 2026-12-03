import z from 'zod';

export const registerUserSchema = z.object({
    name: z.string({ error: "Name is required" }),
    email: z.string({ error: "Email is required" }),
},
    {
        error: 'El cuerpo de la solicitud no es válido',
    }
);

export type RegisterUserInput = z.infer<typeof registerUserSchema>;