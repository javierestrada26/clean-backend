# AGENTS.md

## Commands

- Requires Node.js >= 24. Install dependencies with `npm ci` (npm lockfile).
- Run all tests with `npm test`; run one file with `npm test -- tests/users/domain/entities/user.entity.test.ts`; use `npm run test:watch` for watch mode.
- Typecheck with `npx tsc --noEmit`. `npm run typecheck` is an empty placeholder and performs no validation.
- There is no lint or build script. `npm start` runs the Express server from `src/main.ts` (port 3000 by default, configurable via `PORT`), and `npm run dev` restarts it on changes with `node --watch`.
- In this Windows environment, PowerShell blocks `npm.ps1`/`npx.ps1`; use `npm.cmd` and `npx.cmd` for shell commands.

## Structure and dependency rules

- Single TypeScript ESM package. Feature code lives under `src/users`, `src/payments` and `src/products`; cross-feature domain code lives under `src/shared`.
- Keep clean-architecture dependencies inward: `domain` owns entities and repository interfaces, `application` use cases consume those abstractions, and `infrastructure` provides implementations. Domain code must not depend on application or infrastructure code.
- Always apply dependency inversion when creating use cases or repositories: inject repository interfaces owned by `domain` into use cases through their constructors, never concrete `infrastructure` classes, and make infrastructure repositories implement those domain interfaces.
- `src/users` covers registration and lookup by email through `POST /users` and `GET /users/:email` with SQLite persistence; it is assembled by `createUsersModule()` in `src/users/user.composition.ts` and mounted at `/users` by `src/app.composition.ts`. `SqliteUserRepository` (backed by `better-sqlite3`) implements only `create` and `findByEmail` (the other repository methods still throw) and `InMemoryUserRepository` remains available for tests.
- `src/payments` covers creation and lookup of payments (by `id` and by `reference`) with SQLite persistence; it is assembled by `createPaymentsModule()` in `src/payments/payment.composition.ts`, mounted at `/payments` by `src/app.composition.ts`, and `GET /payments/reference/:reference` must stay declared before `GET /payments/:id`. `SqlitePaymentRepository` (backed by `better-sqlite3`) implements the whole `PaymentRepository` contract: it creates the `payments` table on open (`reference UNIQUE`, `amount REAL CHECK`, status `CHECK`), persists dates as ISO 8601, keeps references case-sensitive through SQLite's binary comparison, translates a duplicate reference to `Error("Payment with reference <reference> already exists.")`, and propagates any other SQLite error unchanged; `InMemoryPaymentRepository` remains available for tests.
- `src/products` covers full CRUD for products (create, list, find by `id`, partial update and delete) with SQLite persistence; it is assembled by `createProductsModule()` in `src/products/product.composition.ts`, mounted at `/products` by `src/app.composition.ts`, and `PATCH /products/:id` accepts partial edits with a provided `images` array replacing the whole list. `SqliteProductRepository` (backed by `better-sqlite3`) implements the whole `ProductRepository` contract: it creates the `products` table on open (`price REAL CHECK`, `stock INTEGER CHECK`), persists `images` as JSON, lists products in insertion order (`ORDER BY rowid`), detects missing products by affected rows (`Error("Product with id <id> does not exist.")` on update, `false` from `delete`), translates a duplicate id to `Error("Product with id <id> already exists.")`, and propagates any other SQLite error unchanged; `InMemoryProductRepository` remains available for tests.
- The three feature modules persist through separate SQLite connections over one shared database file resolved as `databasePath ?? process.env.DATABASE_PATH ?? "data/clean-backend.sqlite"` (the parent directory is created on open).
- Each feature owns a composition root beside its layers: `src/users/user.composition.ts` exports `createUsersModule()`, `src/payments/payment.composition.ts` exports `createPaymentsModule()` and `src/products/product.composition.ts` exports `createProductsModule()`. Each factory instantiates its SQLite repository, its use cases, its controllers and its router through the existing route factory, and returns `{ router, close }`, where `close()` closes only the SQLite connection of that module; these files are composition roots that cross their feature's layers and are not part of the domain.
- `src/app.composition.ts` only imports the three composition factories: `createApp()` creates the three modules, mounts their routers at `/users`, `/payments` and `/products` (with `createPublicRoutes()` at `/` and the mount order preserved), and registers a single `process.once("exit", ...)` that runs the three `close()` calls. The HTTP route tests isolate themselves with `DATABASE_PATH=:memory:` before `createApp()`.
- Layer-specific intent is documented in the README files beside the source directories.

## TypeScript and tests

- Follow the existing ESM imports: relative source imports use explicit `.ts` extensions, and type-only imports use `import type`.
- `strict`, `verbatimModuleSyntax`, and `erasableSyntaxOnly` are enabled. Avoid non-erasable TypeScript constructs such as enums, runtime namespaces, and constructor parameter properties.
- Vitest discovers only `tests/**/*.test.ts`; tests mirror the `src` directory structure. No path aliases are configured.

## Skills

- Project-local skills live in `.opencode/skills/`; `.agents/skills/` contains skills installed from external sources, with their versions pinned in `skills-lock.json`.
- `@clean-architecture` (`clean-architecture`): guides initialization, vertical-feature implementation, and architecture reviews for backend, frontend, and shared modules while respecting the project's directory, naming, and file-responsibility conventions. It does not assume `app.composition.ts` or a server. It is manual-only (`opencode/autoinvoke: false`); use it only when explicitly invoked.
- Store every spec in the project-root `specs/` directory as `specs/NN-slug.md`. Create the directory if it does not exist, and never save specs elsewhere in the project.
- `/spec <feature description>` (`spec`): guides the design of large features before coding, asks clarifying questions, and saves a numbered spec in `specs/NN-slug.md` with `Draft` status. It does not write implementation code.
- `/spec-impl <NN-spec-name>` (`spec-impl`): implements only specs marked `Approved`, following the plan step by step with pauses to review each diff. Branch creation and per-step commits are controlled by `AutoCreateBranch` (default `true`) and `AutoCommitSteps` (default `false`) in `specs/.spec-config.yml`.
- Both skills are manual-only (`disable-model-invocation: true`); use them only when explicitly invoked. Review a draft and change its status to `Approved` before running `/spec-impl`.
