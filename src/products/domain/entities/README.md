# Entities
Se definen los objetos del negocio y las reglas que deben cumplir. Cada entidad representa un concepto del dominio de productos, como por ejemplo, un producto con su nombre, su precio, su stock, su descripción, su categoría y sus imágenes. Las entidades son responsables de mantener la integridad de los datos y garantizar que se cumplan las reglas del negocio.

La entidad `Product` es inmutable: crea instancias congeladas, genera el identificador en formato UUID, recorta los textos de entrada y aplica sus invariantes tanto en la creación como en la actualización parcial. El precio debe ser un número finito mayor que cero, el stock un entero mayor o igual que cero y las imágenes una lista de referencias no vacías, vacía por defecto.
