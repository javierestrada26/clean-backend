# Repositorios de infrastructure
Aquí es donde se encuentran las implementaciones concretas de los contratos definidos en el dominio, como repositorios, servicios externos, y cualquier otra dependencia que la aplicación necesite para funcionar correctamente.

Existen para resolver por ejemplo, la persistencia de datos, el acceso a servicios externos, o cualquier otra funcionalidad que la aplicación requiera para funcionar correctamente. Concretamente, `InMemoryProductRepository` guarda los productos en memoria indexados por `id` e implementa todo el contrato de `ProductRepository`.
