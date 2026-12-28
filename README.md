# Restaurant Management Platform

[![CI](https://github.com/jesus10rm/restaurant-management-platform/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jesus10rm/restaurant-management-platform/actions/workflows/ci.yml)

**Bistro Demo** is a fictional restaurant website and administration dashboard built with Next.js, TypeScript and Prisma. It demonstrates how staff can maintain a shared dish catalogue, publish menus and keep food information consistent across the website.

The public-facing interface and dashboard are in Spanish. This repository is an independent portfolio demonstration with synthetic data, no commercial photographs or real booking configuration.

## Screenshots

| Home | Catalogue |
| --- | --- |
| ![Restaurant home page](docs/screenshots/home.jpg) | ![Dish catalogue with filters](docs/screenshots/catalogue.jpg) |
| **Daily menu** | **Admin overview** |
| ![Published daily menu](docs/screenshots/menus.jpg) | ![Administration overview](docs/screenshots/admin.jpg) |
| **Dish management** | **Daily menu editor** |
| ![Dish list in the admin panel](docs/screenshots/admin-dishes.jpg) | ![Daily menu editor](docs/screenshots/admin-daily.jpg) |

## What you can do

| Public website | Administration |
| --- | --- |
| Browse the catalogue, filter dishes and see featured items | Manage categories, dishes, prices and visibility |
| View daily, group and special menus | Create, schedule and publish menus |
| Check opening hours and demo contact information | Manage hours, allergens and separate dietary/allergen reviews |

### Engineering highlights

- **Shared menu entries:** a dish can be referenced by multiple menus; a menu can also contain its own preparation. SQLite foreign keys and check constraints enforce ownership and protect references.
- **Concurrent editing:** version checks detect stale forms before a write overwrites newer changes.
- **Food information:** recipe changes invalidate previous reviews unless explicitly reconfirmed. Demo food data must never be used for real dietary decisions.
- **Authentication:** Auth.js credentials, bcrypt password hashes, per-process login throttling, and server-side authorization on administrative writes.
- **Date handling:** daily menu publication uses the restaurant's local service date; special menus support date boundaries.

See [the engineering case study](PORTFOLIO.md) for a walkthrough.

## Run with Docker

The quickest way to try the app. It only needs Docker.

```bash
docker compose up --build
```

Open http://localhost:3000. On the first start the database is created with the demo data, and the logs print the administrator email (`admin@example.test`) and a random password **once**. Save it, or read it again with `docker compose logs app`.

Data is kept in a Docker volume. `docker compose down` stops the app; `docker compose down -v` also deletes the data, so the next start creates a new password.

## Run locally

Reference environment: Node.js 24.21+ (24.x), npm 11.19+ (11.x). Commands below assume a Bash-compatible shell and a fresh clone.

```bash
cp .env.example .env
```

Generate a unique secret with `openssl rand -base64 32` and put it in `AUTH_SECRET` in your local `.env`. Keep `DATABASE_URL="file:./demo.db"` and `AUTH_URL="http://localhost:3000"`.

```bash
npm ci
npx prisma migrate deploy
ALLOW_DEMO_SEED=true npm run db:seed
npm run dev
```

The seed creates a local administrator with email `admin@example.test` and prints a randomly generated password once. It refuses to overwrite an existing data set and cannot run in production. For later runs, simply use `npm run dev`. Keep credentials and database files local.

On Windows PowerShell, use `Copy-Item .env.example .env` and run the seed with `$env:ALLOW_DEMO_SEED="true"; npm run db:seed; Remove-Item Env:ALLOW_DEMO_SEED`.

| Route | Purpose |
| --- | --- |
| http://localhost:3000/ | Restaurant home |
| http://localhost:3000/carta | Dish catalogue |
| http://localhost:3000/menus | Daily, group and special menus |
| http://localhost:3000/contacto | Opening hours |
| http://localhost:3000/login | Administrative login |
| http://localhost:3000/admin/carta | Edit the catalogue after login |

Try editing the same dish in two browser tabs. Save from the first and then submit the stale form from the second. Reload to see the newer version. Try inspecting the daily and group menus after updating a linked dish.

## Architecture

```mermaid
flowchart TD
    G["Guest"] --> P["Public pages"]
    A["Administrator"] --> L["Auth.js session"]
    L --> D["Admin dashboard"]
    D --> S["Server actions + Zod"]
    P --> Q["Read queries"]
    S --> DB["Prisma + SQLite"]
    Q --> DB
```

- **UI:** React, Next.js App Router, Tailwind CSS and shadcn/ui
- **Data:** Prisma 7, better-sqlite3 and tracked SQL migrations
- **Validation:** Zod, application policies, database constraints
- **Optional integrations:** Vercel Blob for dish images and CoverManager links (unset by default)
- **Tests:** Node test runner, TypeScript, isolated SQLite fixtures and Playwright check scripts

## Verification

```bash
npm run lint
npm test
npm run build -- --webpack
npm run start
```

The automated tests exercise real server-action logic and database constraints with isolated fixture databases. With the seeded application running, `node scripts/smoke.mjs` checks the public routes and denied admin access. Provide the local demo credentials as `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your terminal environment to check login as well. Browser scripts under `scripts/` are additional local checks and require a Playwright browser installation. See [verification notes](docs/verification.md) for the latest observed results.

## Security and scope

This is a local demonstration. Real customer records, business photos, operational configurations and secrets are excluded. The app uses a clearly marked fictional identity and requests no search indexing. No public admin credentials are provided. The optional storage and booking integrations require separate configuration.

SQLite needs persistent storage in a deployment. Login throttling is process-local; a public deployment would additionally need shared rate limits, HTTPS, appropriate storage controls, backups, dependency monitoring and deployment-specific review. Native booking, point of sale, and inventory are outside the demonstrated scope.

**Author:** Jesús David Rivera Mazuera · [GitHub](https://github.com/jesus10rm)

## Photo credits

The demo dish photos are loaded from Wikimedia Commons:

- [Pumpkin soup](https://commons.wikimedia.org/wiki/File:DSC_7126_Creamy_pumpkin_soup_garnished_with_a_swirl_of_cream_and_chopped_herbs_served_in_a_white_soup_cup.jpg) by PattayaPatrol, CC BY-SA 4.0
- [Salad](https://commons.wikimedia.org/wiki/File:Strawberry_%26_Apple_Salad.jpg) by Saaleha Bamjee, CC BY-SA 2.0
- [Mushroom risotto](https://commons.wikimedia.org/wiki/File:Mushroom_and_Leek_Risotto_%2849535206656%29.jpg) by spurekar, CC BY 2.0
- [Roast chicken](https://commons.wikimedia.org/wiki/File:Red_Lion_and_Sun%2C_Highgate%2C_London_%285560981816%29.jpg) by Ewan Munro, CC BY-SA 2.0
- [Pear](https://commons.wikimedia.org/wiki/File:Pinot_Poached_Pear_%2813590162055%29.jpg) by Ralph Daily, CC BY 2.0
