# Asset Management

Internal web application for asset operations. Manage asset records and lifecycle, purchasing, receiving, transfers, leases, billing, company/branch/outlet data, and role-based access.

## Stack

- Next.js 16 App Router, React 19, TypeScript
- PostgreSQL with Drizzle ORM
- Better Auth for authentication
- Tailwind CSS v4 and shadcn-style UI components

## Requirements

- Node.js with support for `--experimental-strip-types`
- pnpm 11.9.0
- PostgreSQL
- Credentials for Mekari API, Fonnte, and Biznet Object Storage

## Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Set required environment variables in `.env.local`:

   | Variable | Purpose |
   |----------|---------|
   | `DATABASE_URL` | PostgreSQL connection URL |
   | `BETTER_AUTH_SECRET` | Better Auth secret |
   | `BETTER_AUTH_URL` | Application base URL used by Better Auth |
   | `MEKARI_API_BASE_URL` | Mekari API base URL |
   | `MEKARI_API_CLIENT_ID` | Mekari API client ID |
   | `MEKARI_API_CLIENT_SECRET` | Mekari API client secret |
   | `FONNTE_TOKEN` | Fonnte token for WhatsApp OTP and password-reset messages |
   | `NEO_ENDPOINT` | HTTPS Biznet Object Storage endpoint (`*.neo.id` or `s3-stage.biznetgio.net`) |
   | `NEO_ACCESS_KEY` | Object Storage access key |
   | `NEO_SECRET` | Object Storage secret key |
   | `NEO_BUCKET` | Object Storage bucket name |

3. Apply database migrations:

   ```bash
   pnpm db:migrate
   ```

4. Start development server:

   ```bash
   pnpm dev
   ```

The application uses `DATABASE_URL` for PostgreSQL and sets the database session timezone to `Asia/Jakarta`.

## Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Next.js development server with Webpack |
| `pnpm dev:turbo` | Start Next.js development server with Turbopack |
| `pnpm build` | Build production application |
| `pnpm build:memory` | Build with experimental memory-usage debugging |
| `pnpm start` | Start production server |
| `pnpm db:generate` | Generate Drizzle migrations from schema changes |
| `pnpm db:migrate` | Apply Drizzle migrations |
| `pnpm db:push` | Push schema directly to database |
| `pnpm db:studio` | Open Drizzle Studio |
| `pnpm uploads:migrate` | Migrate stored upload paths |
| `pnpm auth:generate` | Generate Better Auth Drizzle schema |
| `pnpm test` | Run Node.js tests for auth and upload-path modules |
| `pnpm test:e2e` | Run Playwright end-to-end tests |
| `pnpm lint` | Run ESLint |
| `pnpm format` | Format TypeScript files with Prettier |
| `pnpm typecheck` | Run TypeScript without emitting files |

## Main areas

- **Assets:** inventory, asset codes, categories, brands, suppliers, specifications, processors, RAM, storage, and banks
- **Asset transactions:** purchase requests, purchase orders, received assets, and rent billing
- **Distribution:** asset transfers, transfer receipts, and leases
- **Network:** companies, branches, and outlets
- **Application setup:** users, roles, modules, and menus

Dashboard pages require an authenticated user. Navigation is filtered by the current user's active roles and permissions.
