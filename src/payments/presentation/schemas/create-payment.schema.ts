import z from 'zod';

export const createPaymentSchema = z.object({
    reference: z.string({ error: "Reference is required" }),
    amount: z.number({ error: "Amount is required" }),
    customerId: z.string({ error: "Customer id is required" }),
},
    {
        error: 'El cuerpo de la solicitud no es válido',
    }
);

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
