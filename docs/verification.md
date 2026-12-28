# Verification report

Local verification of the anonymized demonstration, using Node.js 24.24.0 and npm 11.21.3.

- Dependency installation and Prisma client generation succeeded.
- ESLint completed without warnings or errors.
- 32 tests passed, including SQLite integration fixtures.
- All 15 migrations applied to a newly created SQLite database.
- Demo seed succeeded; a second run was rejected to protect existing content.
- SQLite integrity and foreign-key checks passed.
- The production build was checked with the webpack backend.
- CI is configured to repeat installation, migrations, demo seeding, lint, tests and build.

Runtime and dependency review results are recorded below when available. This is a source review and local verification, not a penetration test or a certification of production security.

## Runtime smoke test

Started the compiled application on a local loopback address. Public routes (home, catalogue, menus, contact, login, robots and sitemap) returned HTTP 200. An anonymous request to the admin catalogue redirected to login. A freshly provisioned test administrator authenticated through the Auth.js credentials endpoint, received a session cookie and loaded the protected catalogue (HTTP 200).

## Dependency review

The initial production-dependency audit reported 28 advisories (10 moderate, 15 high and 3 critical), including transitive dependencies. The repository must remain private and the demo local until the dependency review is resolved. No production deployment has been performed.
