# Repositorios de infrastructure
Aquí es donde se encuentran las implementaciones concretas de los contratos definidos en el dominio, como repositorios, servicios externos, y cualquier otra dependencia que la aplicación necesite para funcionar correctamente.

Existen para resolver por ejemplo, la persistencia de datos, el acceso a servicios externos, o cualquier otra funcionalidad que requiera la aplicación para funcionar correctamente. Concretamente, `InMemoryPaymentRepository` guarda los pagos en memoria indexados por `id` y por `reference`.
