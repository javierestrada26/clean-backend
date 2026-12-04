import { describe, expect, test } from "vitest";
import { Product } from "../../../../src/products/domain/entities/product.entity.ts";
import { ValidationError } from "../../../../src/shared/domain/errors/domain.errors.ts";

describe('Product Entity', () => {

    const baseProduct = {
        name: 'Camiseta de algodón',
        price: 1500,
        stock: 10,
        description: 'Camiseta de algodón orgánico',
        category: 'ropa',
    };

    test('crea un producto y recorta nombre, descripción y categoría', () => {

        const product = Product.create({
            ...baseProduct,
            name: '   Camiseta de algodón   ',
            description: '   Camiseta de algodón orgánico   ',
            category: '   ropa   ',
        });

        expect(product).toBeInstanceOf(Product);
        expect(product.name).toBe('Camiseta de algodón');
        expect(product.description).toBe('Camiseta de algodón orgánico');
        expect(product.category).toBe('ropa');
        expect(product.price).toBe(1500);
        expect(product.stock).toBe(10);
    });

    test('usa una lista de imágenes vacía cuando no se envía el campo', () => {

        const product = Product.create(baseProduct);

        expect(product.images).toEqual([]);
        expect(Object.isFrozen(product.images)).toBe(true);
    });

    test('acepta una lista de imágenes y recorta cada URL', () => {

        const product = Product.create({
            ...baseProduct,
            images: ['   https://example.com/camiseta.png   ', 'https://example.com/camiseta-2.png'],
        });

        expect(product.images).toEqual([
            'https://example.com/camiseta.png',
            'https://example.com/camiseta-2.png',
        ]);
    });

    test('devuelve una instancia congelada con los siete campos definidos', () => {

        const product = Product.create(baseProduct);

        expect(Object.isFrozen(product)).toBe(true);
        expect(Object.keys(product).sort()).toEqual([
            'category',
            'description',
            'id',
            'images',
            'name',
            'price',
            'stock',
        ]);
    });

    test('genera un identificador con formato UUID v4', () => {

        const product = Product.create(baseProduct);

        expect(product.id).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
        );
    });

    test('asigna identificadores diferentes a dos productos creados', () => {

        const firstProduct = Product.create(baseProduct);
        const secondProduct = Product.create({ ...baseProduct, name: 'Pantalón de mezclilla' });

        expect(firstProduct.id).not.toBe(secondProduct.id);
    });

    test.each([
        ['   '],
        ['']
    ])('rechaza el nombre vacío tras trim (%j)', (name) => {
        expect(() => Product.create({ ...baseProduct, name })).toThrow(ValidationError);
    });

    test.each([
        [0],
        [-100],
        [Number.NaN],
        [Number.POSITIVE_INFINITY]
    ])('rechaza el price no finito o menor o igual que cero (%s)', (price) => {
        expect(() => Product.create({ ...baseProduct, price })).toThrow(ValidationError);
    });

    test.each([
        [-1],
        [1.5],
        [Number.NaN]
    ])('rechaza el stock que no es un entero mayor o igual que cero (%s)', (stock) => {
        expect(() => Product.create({ ...baseProduct, stock })).toThrow(ValidationError);
    });

    test.each([
        ['   '],
        ['']
    ])('rechaza la descripción vacía tras trim (%j)', (description) => {
        expect(() => Product.create({ ...baseProduct, description })).toThrow(ValidationError);
    });

    test.each([
        ['   '],
        ['']
    ])('rechaza la categoría vacía tras trim (%j)', (category) => {
        expect(() => Product.create({ ...baseProduct, category })).toThrow(ValidationError);
    });

    test('rechaza las imágenes vacías tras trim', () => {
        expect(() => Product.create({
            ...baseProduct,
            images: ['https://example.com/camiseta.png', '   '],
        })).toThrow(ValidationError);
    });

    test('actualiza solo los campos recibidos y conserva el identificador', () => {

        const product = Product.create({
            ...baseProduct,
            images: ['https://example.com/camiseta.png'],
        });

        const updatedProduct = product.update({ price: 2000, stock: 3 });

        expect(updatedProduct).toBeInstanceOf(Product);
        expect(updatedProduct.id).toBe(product.id);
        expect(updatedProduct.name).toBe(product.name);
        expect(updatedProduct.price).toBe(2000);
        expect(updatedProduct.stock).toBe(3);
        expect(updatedProduct.description).toBe(product.description);
        expect(updatedProduct.category).toBe(product.category);
        expect(updatedProduct.images).toEqual(['https://example.com/camiseta.png']);
    });

    test('reemplaza la lista completa de imágenes al actualizarlas', () => {

        const product = Product.create({
            ...baseProduct,
            images: ['https://example.com/camiseta.png', 'https://example.com/camiseta-2.png'],
        });

        const updatedProduct = product.update({ images: ['https://example.com/camiseta-nueva.png'] });

        expect(updatedProduct.images).toEqual(['https://example.com/camiseta-nueva.png']);
    });

    test('rechaza una actualización con valores inválidos', () => {

        const product = Product.create(baseProduct);

        expect(() => product.update({ name: '   ' })).toThrow(ValidationError);
        expect(() => product.update({ price: 0 })).toThrow(ValidationError);
        expect(() => product.update({ stock: -1 })).toThrow(ValidationError);
    });

    const basePersistedProduct = {
        id: 'producto-existente-1',
        name: 'Camiseta de algodón',
        price: 1500,
        stock: 10,
        description: 'Camiseta de algodón orgánico',
        category: 'ropa',
        images: ['https://example.com/camiseta.png'],
    };

    test('fromPersistence conserva el identificador sin generar uno nuevo', () => {

        const product = Product.fromPersistence(basePersistedProduct);

        expect(product).toBeInstanceOf(Product);
        expect(product.id).toBe('producto-existente-1');
    });

    test('fromPersistence aplica las validaciones y recorta los campos de texto', () => {

        const product = Product.fromPersistence({
            ...basePersistedProduct,
            name: '   Camiseta de algodón   ',
            description: '   Camiseta de algodón orgánico   ',
            category: '   ropa   ',
            images: ['   https://example.com/camiseta.png   ', 'https://example.com/camiseta-2.png'],
        });

        expect(product.name).toBe('Camiseta de algodón');
        expect(product.description).toBe('Camiseta de algodón orgánico');
        expect(product.category).toBe('ropa');
        expect(product.price).toBe(1500);
        expect(product.stock).toBe(10);
        expect(product.images).toEqual([
            'https://example.com/camiseta.png',
            'https://example.com/camiseta-2.png',
        ]);
    });

    test('fromPersistence devuelve una instancia congelada con una copia congelada de images', () => {

        const images = ['https://example.com/camiseta.png'];
        const product = Product.fromPersistence({ ...basePersistedProduct, images });

        expect(Object.isFrozen(product)).toBe(true);
        expect(Object.isFrozen(product.images)).toBe(true);
        expect(product.images).not.toBe(images);
        expect(product.images).toEqual(images);
    });

    test.each([
        ['name vacío tras trim', { name: '   ' }],
        ['price no positivo', { price: 0 }],
        ['stock no entero', { stock: 1.5 }],
        ['description vacía tras trim', { description: '' }],
        ['category vacía tras trim', { category: '   ' }],
        ['images con URL vacía', { images: ['https://example.com/camiseta.png', '   '] }],
    ])('fromPersistence rechaza datos persistidos inválidos: %s', (_, invalidData) => {
        expect(() => Product.fromPersistence({ ...basePersistedProduct, ...invalidData })).toThrow(ValidationError);
    });
});
