import z from 'zod';

export const updateProductSchema = z.object({
    name: z.string({ error: "Name must be a string" }).optional(),
    price: z.number({ error: "Price must be a number" }).optional(),
    stock: z.number({ error: "Stock must be a number" }).optional(),
    description: z.string({ error: "Description must be a string" }).optional(),
    category: z.string({ error: "Category must be a string" }).optional(),
    images: z.array(z.url({ error: "Images must be valid URLs" })).optional(),
},
    {
        error: 'El cuerpo de la solicitud no es válido',
    }
).refine((product) => Object.keys(product).length > 0, {
    error: 'La actualización debe incluir al menos un campo',
});

export type UpdateProductInput = z.infer<typeof updateProductSchema>;
