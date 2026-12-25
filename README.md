# La Rueda Market

Full-stack e-commerce and retail management platform designed for a rural grocery store.

La Rueda Market is an academic MVP that brings customer ordering, inventory management, scheduled deliveries, physical sales, purchasing and financial tracking into one application. The project addresses a rural retail scenario in which products may need to be purchased after customer orders have been consolidated, rather than kept permanently in stock.

## Live demo

| Resource | Link |
| --- | --- |
| Web application | [la-rueda-market.vercel.app](https://la-rueda-market.vercel.app) |
| REST API | [Backend API](https://la-rueda-market.onrender.com/api) |
| API documentation | [Swagger UI](https://la-rueda-market.onrender.com/api/docs) |
| Source code | [GitHub repository](https://github.com/Elena-0718/La-Rueda-Market) |

**Project status:** Deployed academic portfolio project. It is not currently operated as a commercial service and does not have real customers. The interface is currently in Spanish. Administrator access is not publicly shared.

## Features

### Customer application

- Account registration and authentication.
- Product catalog with search and category filters.
- Shopping cart, order placement and order history.
- Scheduled delivery or in-store pickup.
- Cash and bank transfer payment records.
- Favorite products and recipe-based product recommendations.

### Administration dashboard

| Module | Functionality |
| --- | --- |
| Users and access | Manage accounts, roles and account status. |
| Catalog | Manage products, categories and recipes. |
| Orders and deliveries | Review orders, validate payment records and organize fulfillment. |
| Inventory | Track physical stock, inventory movements and configurable stock and expiration alerts. |
| Purchasing | Record supplier purchases, costs and purchases associated with scheduled orders. |
| Physical sales | Record in-store transactions and deduct available stock. |
| Expenses and cash management | Record operating expenses, daily cash closings and transfers to bank accounts or digital wallets. |
| Financial reporting | Review income, expenses and operational reports that support accounting tasks. |

Payment records are managed within the application; this project does not claim to provide an integrated payment gateway or certified accounting system.

## Business logic

A central design decision is to separate **physical inventory** from **purchase-to-order fulfillment**.

- Scheduled online orders can be accepted even when immediate physical stock is unavailable. Products can be purchased before the scheduled delivery date.
- In-store sales require sufficient physical stock.
- Inventory purchases increase physical stock, while purchases intended for scheduled orders record their cost without automatically increasing physical inventory.
- Physical sales reduce stock. Delivered orders reduce stock for products that are subject to inventory tracking.
- Daily cash management focuses on physical cash; electronic payment records are handled separately.

This model supports order consolidation, planned purchasing of perishable goods, and more flexible stock management for rural retail operations.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, Axios, React Router |
| Backend | Node.js, NestJS, TypeScript |
| Database | PostgreSQL, TypeORM |
| Authentication | JWT, bcrypt, role-based access control |
| API documentation | Swagger / OpenAPI |
| Deployment | Vercel (frontend), Render (backend), Supabase (PostgreSQL) |
| Development workflow | Git, GitHub, feature branches, pull requests, Conventional Commits |

## Architecture

The application uses a separate frontend and a modular REST API, with PostgreSQL for persistent storage.

```mermaid
flowchart LR
    C[Customer interface] --> API[NestJS REST API]
    A[Admin dashboard] --> API
    API --> AUTH[Authentication and authorization]
    API --> M[Business modules]
    AUTH --> DB[(PostgreSQL)]
    M --> DB
```

### Repository structure

```text
La-Rueda-Market/
├── backend/       # NestJS API, business modules and entities
├── frontend/      # React application and administration dashboard
├── docs/          # Project documentation
├── .gitignore
├── LICENSE
└── README.md
```

The backend separates business logic into domain-specific modules, services, repositories and entities. The frontend organizes UI components, routes and application features independently of the API.

### User roles

- `CLIENT`: browses the catalog, places orders, records payments and manages personal shopping activity.
- `ADMIN`: manages the store's catalog, orders, users, inventory, sales and operational reporting.

## Getting started

### Prerequisites

- Node.js and npm (a current LTS version compatible with the project's dependencies).
- PostgreSQL running locally.
- Git.
- A dedicated local database for development.

### 1. Clone the repository

```bash
git clone https://github.com/Elena-0718/La-Rueda-Market.git
cd La-Rueda-Market
```

### 2. Configure and run the backend

From the repository root:

```bash
cd backend
npm install
```

Create `backend/.env.development` with the following configuration. Replace placeholder values with your own local development credentials and create the corresponding PostgreSQL database before starting the API.

```dotenv
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_local_database_password
DB_NAME=la_rueda_market
JWT_SECRET=your_unique_random_secret
JWT_EXPIRES_IN=1d
ADMIN_PHONE=your_local_admin_phone
ADMIN_PASSWORD=your_local_admin_password
ENABLE_DEMO_PASSWORD_RESET=false
```

Generate a unique JWT secret for your environment:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Do not commit real environment files or reuse production credentials locally. The administrator seed configuration is intended for initial account creation; changing the environment variables does not reset an existing account's password. The current database configuration uses automatic schema synchronization, so use a disposable or dedicated development database rather than a production database for local testing.

Start the API:

```bash
npm run start:dev
```

- Local API: <http://localhost:3000/api>
- Local Swagger UI: <http://localhost:3000/api/docs>

### 3. Configure and run the frontend

Open a second terminal from the repository root:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:3000/api
```

Start the development server:

```bash
npm run dev
```

Open <http://localhost:5173> (or the URL displayed by Vite).

## Security and project limitations

The project includes JWT authentication, bcrypt password hashing, role-based authorization and environment-based administrator configuration. Administrator credentials and the deployment signing secret were rotated as part of a security hardening update.

Password recovery is implemented as a local demonstration. Public password recovery is intentionally disabled until a secure, private delivery channel and production-ready abuse prevention are available. No external SMS, WhatsApp or email delivery service is integrated at this stage. Additional security testing is planned.

Environment-specific secrets must be configured outside source control. This academic MVP should not be treated as a fully security-audited production system.

## Build and testing

From `backend/`:

```bash
npm run build
npm test
npm run test:e2e
```

From `frontend/`:

```bash
npm run build
npm run lint
```

**Validation completed:** backend compilation, basic local authentication and deployed administrator login after the security update. The commands above provide entry points for further checks; full automated test coverage and security regression testing have not been established.

## Roadmap

- Integrate secure password recovery through a private messaging channel.
- Expand automated tests for authentication, authorization and core business workflows.
- Adopt database migrations and strengthen transactional consistency for inventory and financial operations.
- Introduce restricted seller and delivery staff roles.
- Add staff payment management and customer loyalty benefits.
- Support both English and Spanish interfaces.

## Author

**Nórida Elena Rueda Peña**

Software Analysis and Development Technologist — SENA, Colombia.

[GitHub profile](https://github.com/Elena-0718)

## License

This repository is distributed under the [MIT License](LICENSE).
