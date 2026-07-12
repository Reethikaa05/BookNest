# EN2H Booking Platform API

A REST API for managing bookable **services** and **customer bookings**, built with **NestJS**, **TypeORM**, and **JWT authentication**, submitted for the EN2H Software Engineer Intern (NestJS) technical assignment.

A companion **Project Monitoring Dashboard** (static HTML/CSS/JS, inspired by a premium analytics-UI concept) is included in `/frontend` and consumes this API directly for login, service management, and booking management with live charts.

---

## 1. Project Overview

- **Auth**: Register / Login with JWT (Bearer tokens), passwords hashed with bcrypt.
- **Services**: Full CRUD, only authenticated users can create/update/delete; anyone can browse.
- **Bookings**: Public booking creation (no login required), status lifecycle managed via enum (`PENDING → CONFIRMED/CANCELLED → COMPLETED`), with business-rule guards.
- **Validation**: `class-validator` DTOs on every input, global `ValidationPipe` (whitelist + transform).
- **Error handling**: Global exception filter returns a consistent JSON error envelope; global interceptor wraps successful responses in a consistent success envelope.
- **API docs**: Swagger UI at `/api/docs` + a ready-to-import Postman collection.
- **Pagination, search & filtering** on both Services and Bookings list endpoints.
- **Duplicate booking prevention** for the same service/date/time slot.
- **Unit tests** (business rules) + **e2e tests** (full HTTP flow).
- **Docker & docker-compose** (API + Postgres) for one-command startup.
- Works out of the box with **SQLite** (zero setup) or **PostgreSQL** (production-like).

---

## 2. Dashboard & API Preview

Here are screenshots of the running Project Monitoring Dashboard and the backend Swagger API documentation:

### 📊 Real-Time Analytics Dashboard
![Overview Dashboard](screenshots/Screenshot_12-7-2026_04417_localhost.jpeg)
*The main overview dashboard showcasing high-fidelity responsive charts (bookings trend and status breakdown), live KPIs, capacity utilization gauges, and recent activity feed.*

### 🛠️ Service & Catalog Management
![Services View](screenshots/Screenshot_12-7-2026_04442_localhost.jpeg)
*The service management interface allowing administrators to create, update, deactivate, and remove bookable services dynamically.*

### 📅 Bookings & Status Lifecycle
![Bookings View](screenshots/Screenshot_12-7-2026_04456_localhost.jpeg)
*The customer bookings interface displaying real-time booking details, status badges, pagination, search filter, and status update actions.*

### 📄 Interactive API Documentation (Swagger)
![Swagger API Documentation](screenshots/Screenshot_12-7-2026_04510_localhost.jpeg)
*The fully interactive Swagger UI (available at `/api/docs`) displaying documented request/response envelopes, JWT bearer auth configuration, and validation guards.*

### 🔐 Secure Authentication & Portal
![User Authentication Portal](screenshots/Screenshot_12-7-2026_04522_localhost.jpeg)
*The login and registration screen with sliding tabs, input validation, and option to load seeded demo admin credentials.*

---

## 3. System Architecture

Below is the high-level system architecture of the EN2H Booking Platform, displaying client entry points, security middleware, NestJS modular application components, and database persistence layers:

```mermaid
graph TD
    classDef client fill:#818cf8,stroke:#312e81,stroke-width:2px,color:#fff;
    classDef middleware fill:#f472b6,stroke:#4c0519,stroke-width:2px,color:#fff;
    classDef module fill:#6366f1,stroke:#1e1b4b,stroke-width:2px,color:#fff;
    classDef db fill:#22d3ee,stroke:#083344,stroke-width:2px,color:#000;
    
    subgraph Clients ["Client Layer"]
        FD["Frontend Dashboard <br> (HTML/CSS/JS)"]:::client
        SW["Swagger UI <br> (Interactive Docs)"]:::client
        PM["Postman <br> (API Testing)"]:::client
    end

    subgraph Security ["HTTP & Middleware Layer"]
        HL["Helmet.js <br> (Security Headers)"]:::middleware
        CR["CORS <br> (Cross-Origin Resource Sharing)"]:::middleware
        TR["Throttler Guard <br> (Rate Limiting)"]:::middleware
    end

    subgraph NestJS ["NestJS Application Layer"]
        App["AppModule (Core)"]:::module
        
        subgraph AuthMod ["Auth Module"]
            AC["AuthController"]:::module
            AS["AuthService"]:::module
            JWT["JWT Guard & Passport Strategy"]:::module
        end

        subgraph SvcMod ["Services Module"]
            SC["ServicesController"]:::module
            SS["ServicesService"]:::module
        end

        subgraph BkMod ["Bookings Module"]
            BC["BookingsController"]:::module
            BS["BookingsService"]:::module
        end
    end

    subgraph DB ["Database & Persistence Layer"]
        ORM["TypeORM (Object Relational Mapper)"]:::db
        SQL["SQLite / PostgreSQL"]:::db
    end

    %% Connections
    FD & SW & PM -->|HTTP Requests| HL
    HL --> CR
    CR --> TR
    
    TR -->|Routing| App
    App --> AuthMod & SvcMod & BkMod
    
    %% Auth Guard interactions
    SC & BC -->|Guarded by| JWT
    
    %% Services/Bookings db interactions
    AS & SS & BS --> ORM
    ORM --> SQL
```

---

## 4. Tech Stack

| Layer            | Choice                                   |
|-------------------|-------------------------------------------|
| Framework         | NestJS 10 (TypeScript)                    |
| ORM               | TypeORM                                   |
| Database          | PostgreSQL (preferred) or SQLite (default, zero-config) |
| Auth              | Passport JWT strategy + bcrypt            |
| Validation        | class-validator / class-transformer       |
| Docs              | @nestjs/swagger (OpenAPI) + Postman       |
| Tests             | Jest + Supertest                          |
| Containerization  | Docker / docker-compose                   |

---

## 5. Project Structure

```
booking-platform/
├── src/
│   ├── auth/                 # Register, Login, JWT strategy & guard
│   │   ├── dto/
│   │   ├── entities/user.entity.ts
│   │   ├── guards/jwt-auth.guard.ts
│   │   ├── strategies/jwt.strategy.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   └── auth.module.ts
│   ├── services/              # Service CRUD (auth required to mutate)
│   │   ├── dto/
│   │   ├── entities/service.entity.ts
│   │   ├── services.controller.ts
│   │   ├── services.service.ts
│   │   └── services.module.ts
│   ├── bookings/              # Booking creation & lifecycle
│   │   ├── dto/
│   │   ├── entities/booking.entity.ts
│   │   ├── enums/booking-status.enum.ts
│   │   ├── bookings.controller.ts
│   │   ├── bookings.service.ts
│   │   ├── bookings.service.spec.ts
│   │   └── bookings.module.ts
│   ├── common/                # Cross-cutting concerns
│   │   ├── decorators/        # @CurrentUser, @IsNotPastDate
│   │   ├── dto/pagination-query.dto.ts
│   │   ├── filters/http-exception.filter.ts
│   │   └── interceptors/transform.interceptor.ts
│   ├── database/
│   │   ├── data-source.ts     # TypeORM CLI data source
│   │   ├── migrations/        # SQL migrations
│   │   └── seeds/seed.ts      # Demo data seeder
│   ├── app.module.ts
│   └── main.ts
├── test/                      # e2e tests
├── postman/                   # Postman collection
├── frontend/                  # Project Monitoring Dashboard (static, consumes the API)
├── .env.example
├── docker-compose.yml
├── Dockerfile
└── README.md
```

---

## 6. Installation Steps

> **Note:** This sandbox environment has no outbound network access, so dependencies could not be `npm install`-ed or executed here — the full source was hand-written and reviewed for correctness. Please run the steps below locally.

```bash
# 1. Extract the zip / clone the repo
cd booking-platform

# 2. Install dependencies
npm install

# 3. Copy environment variables
cp .env.example .env

# 4. (SQLite path — zero setup) just start the app, see section 9.
#    (Postgres path) see section 8 for DB setup first.
```

---

## 7. Environment Variables

All variables live in `.env` (see `.env.example`):

| Variable         | Description                                   | Default                        |
|-------------------|------------------------------------------------|----------------------------------|
| `NODE_ENV`        | `development` / `production`                  | `development`                  |
| `PORT`            | HTTP port                                      | `3000`                         |
| `DB_TYPE`         | `sqlite` or `postgres`                         | `sqlite`                       |
| `DB_NAME`         | SQLite file path **or** Postgres DB name       | `data/booking-platform.sqlite` |
| `DB_HOST`         | Postgres host (postgres only)                  | `localhost`                    |
| `DB_PORT`         | Postgres port (postgres only)                  | `5432`                         |
| `DB_USERNAME`     | Postgres username (postgres only)              | `postgres`                     |
| `DB_PASSWORD`     | Postgres password (postgres only)              | `postgres`                     |
| `JWT_SECRET`      | Secret used to sign JWTs                       | *(set your own)*               |
| `JWT_EXPIRES_IN`  | Access token TTL                               | `1d`                            |

---

## 8. Database Setup

### Option A — SQLite (fastest, default)
Nothing to install. On first run, `synchronize: true` (dev-only) will create the SQLite file/tables automatically at `data/booking-platform.sqlite`. Just run the app (section 9) or, if you'd rather use migrations explicitly, run:

```bash
npm run migration:run
```

### Option B — PostgreSQL (preferred by the assignment)
```bash
# set DB_TYPE=postgres in .env and fill DB_HOST/PORT/USERNAME/PASSWORD/NAME

# Using Docker (spins up Postgres for you):
docker compose up -d postgres

# Run migrations:
npm run migration:run
```

### Seed demo data (optional, either DB)
```bash
npm run seed
```
This clears the existing schema and creates a demo admin user (`admin@en2h.com` / `Admin@123`), 4 sample services, and 40+ staggered bookings across a 21-day window (past 14 days and next 7 days) to fully populate the dashboard trend line and status charts.

---

## 9. Running the Application

```bash
# Development (watch mode)
npm run start:dev

# Production build
npm run build
npm run start:prod
```

The API will be available at:
- Base URL: `http://localhost:3000/api/v1`
- Swagger UI: `http://localhost:3000/api/docs`

### Running with Docker (API + Postgres)
```bash
docker compose up --build
```
This builds the API image and starts it alongside a Postgres container. Run migrations once the containers are healthy:
```bash
docker compose exec api npm run migration:run
```

---

## 10. Running Migrations

```bash
npm run migration:run       # apply migrations
npm run migration:revert    # roll back the last migration
npm run migration:generate --name=SomeChange   # generate a new migration from entity diffs
```

Migration files live in `src/database/migrations/`. An initial migration (`InitSchema`) creates `users`, `services`, and `bookings` tables with the appropriate foreign key (`bookings.serviceId → services.id`, `ON DELETE CASCADE`) and a composite index on `(serviceId, bookingDate, bookingTime)` to keep duplicate-slot lookups fast.

> Note: When `DB_TYPE=sqlite` and `NODE_ENV != production`, TypeORM `synchronize` is enabled for convenience so you can run the app instantly without migrations. Migrations are provided (and are the required path for Postgres/production) per the assignment's submission requirements.

---

## 11. API Documentation

- **Swagger UI**: `http://localhost:3000/api/docs` — interactive, supports "Authorize" with your JWT.
- **Postman collection**: `postman/EN2H-Booking-Platform.postman_collection.json` — import into Postman; it auto-captures `accessToken`, `serviceId`, and `bookingId` into collection variables as you run requests top-to-bottom.

### Endpoint Summary

All routes are prefixed with `/api/v1`. Every response is wrapped as `{ success, statusCode, data, timestamp }` on success, or `{ success: false, statusCode, message, error, path, method, timestamp }` on error.

| Method | Endpoint                  | Auth | Description                              |
|--------|----------------------------|------|-------------------------------------------|
| GET    | `/`                        | ❌   | Base root endpoint (returns API health)   |
| POST   | `/auth/register`           | ❌   | Register a new user                       |
| POST   | `/auth/login`               | ❌   | Login, returns JWT                        |
| POST   | `/services`                 | ✅   | Create a service                          |
| GET    | `/services`                 | ❌   | List services (`page`, `limit`, `search`, `isActive`) |
| GET    | `/services/:id`             | ❌   | Get a service by id                       |
| PATCH  | `/services/:id`             | ✅   | Update a service                          |
| DELETE | `/services/:id`             | ✅   | Delete a service                          |
| POST   | `/bookings`                 | ❌   | Create a booking (public)                 |
| GET    | `/bookings`                 | ❌   | List bookings (`page`, `limit`, `search`, `status`, `serviceId`) |
| GET    | `/bookings/:id`             | ❌   | Get a booking by id                       |
| PATCH  | `/bookings/:id/status`      | ❌   | Update booking status                     |
| PATCH  | `/bookings/:id/cancel`      | ❌   | Cancel a booking                          |

> The assignment did not require auth on booking-status/cancel endpoints; they are left public to mirror "Customers can create bookings without authentication." In a real production system these two would typically sit behind either customer-session auth or a staff-only JWT guard — see "Future Improvements".

### Business Rules Enforced
- A booking must reference an **existing** and **active** service (`404`/`400` otherwise).
- `bookingDate` cannot be in the past (custom `class-validator` decorator).
- Duplicate bookings for the same `serviceId` + `bookingDate` + `bookingTime` are rejected with `409 Conflict` (only `PENDING`/`CONFIRMED` bookings block a slot — a cancelled booking frees it up).
- A `CANCELLED` or `COMPLETED` booking is terminal — its status can no longer be changed (`400`).
- Only authenticated users can create/update/delete services; listing/reading services and creating/reading bookings is public.

---

## 12. Running Tests

```bash
npm run test          # unit tests (bookings business rules, etc.)
npm run test:cov       # unit tests with coverage
npm run test:e2e       # full HTTP e2e flow (register → create service → book → confirm → cancel)
```

---

## 13. Frontend Dashboard (Bonus)

`/frontend` contains a standalone **Project Monitoring Dashboard**-style UI (glassmorphism cards, gradient accents, animated charts, dark theme) adapted to this booking domain. It talks directly to the API via `fetch`.

To use it:
1. Start the API (`npm run start:dev`).
2. Serve the frontend folder using a local web server:
   ```bash
   npx serve -l 5000 frontend
   ```
3. Open `http://localhost:5000` in a browser.
4. Log in / register, then manage services and bookings from the dashboard — stats, charts, and tables update live from the API.

---

## 14. Assumptions Made

- SQLite was chosen as the **default** DB for zero-friction local evaluation, with full PostgreSQL support (preferred by the brief) available via `DB_TYPE=postgres` and `docker-compose`.
- `bookingDate`/`bookingTime` are stored as separate `date` / `HH:mm` fields (rather than a single `timestamp`) to match the model fields listed in the assignment exactly.
- "Prevent duplicate bookings for the same service, date and time" (bonus) was interpreted as: only `PENDING`/`CONFIRMED` bookings occupy a slot; a `CANCELLED` booking releases it.
- Booking status mutation endpoints (`/status`, `/cancel`) were left public, consistent with "customers can create bookings without authentication" — see note above and Future Improvements.
- `duration` is stored in minutes; `price` as a decimal (2 dp).
- A global response envelope (`success/data/timestamp`) was added for consistency across all endpoints — this is a common REST convention, not explicitly requested, but improves API predictability for frontend consumers.

## 15. Future Improvements

- Refresh token flow + token rotation/blacklisting.
- Role-based access control (e.g. `STAFF` vs `CUSTOMER`) and gate booking status changes behind staff auth.
- Rate limiting per-IP on public booking creation to prevent spam (a basic global `ThrottlerModule` is already wired in).
- Idempotency keys on `POST /bookings` for safer client retries.
- Soft-deletes for services (so historical bookings retain a reference even after a service is "deleted").
- Email/SMS notifications on booking status changes.
- CI pipeline (GitHub Actions) running lint + unit + e2e tests on every PR.

---

## 16. Live Demo / Submission Notes

- **GitHub Repository**: [https://github.com/Reethikaa05/BookNest](https://github.com/Reethikaa05/BookNest)
- **Live Frontend URL**: [https://booknest-dashboard.onrender.com/](https://booknest-dashboard.onrender.com/)
- **Live API Swagger Documentation**: [https://booknest-7gf0.onrender.com/api/docs](https://booknest-7gf0.onrender.com/api/docs)
- **Postman Collection**: Located at `postman/EN2H-Booking-Platform.postman_collection.json`
- **Demo Admin Credentials**: `admin@en2h.com` / `Admin@123`
