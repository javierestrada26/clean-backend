import z from 'zod';

export const createProductSchema = z.object({
    name: z.string({ error: "Name is required" }),
    price: z.number({ error: "Price is required" }),
    stock: z.number({ error: "Stock is required" }),
    description: z.string({ error: "Description is required" }),
    category: z.string({ error: "Category is required" }),
    images: z.array(z.url({ error: "Images must be valid URLs" })).optional(),
},
    {
        error: 'El cuerpo de la solicitud no es válido',
    }
);

export type CreateProductInput = z.infer<typeof createProductSchema>;
