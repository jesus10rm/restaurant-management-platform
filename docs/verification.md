# Verification report

Local verification of the anonymized demonstration, using Node.js 24.24.0 and npm 11.21.3.

- Dependency installation and Prisma client generation succeeded.
- ESLint completed without warnings or errors.
- 32 tests passed, including SQLite integration fixtures.
- All 15 migrations applied to a newly created SQLite database.
- Demo seed succeeded; a second run was rejected to protect existing content.
- SQLite integrity and foreign-key checks passed.
- The production build completed with the webpack backend, both before and after the dependency updates.
- CI is configured to repeat installation, migrations, demo seeding, lint, tests and build.

The initial GitHub Actions workflow also completed successfully (run 52304927476). This is a source review and local verification, not a penetration test or a certification of production security.

## Runtime smoke test

Started the compiled application on a local loopback address before and after the dependency updates. The reusable check is `node scripts/smoke.mjs`. Public routes (home, catalogue, menus, contact, login, robots and sitemap) returned HTTP 200. An anonymous request to the admin catalogue redirected to login. A freshly provisioned test administrator authenticated through the Auth.js credentials endpoint, received a session cookie and loaded the protected catalogue (HTTP 200).

## Dependency review

The initial production-dependency audit reported 28 advisories (10 moderate, 15 high and 3 critical). Updated Next.js to 16.5.3, Prisma/client/adapter to 7.10.1, Vercel Blob to 3.0.1 and Zod to 4.6.7. Patched affected transitive dependencies, including Effect 3.22.6 and mysql2 3.27.0, using targeted overrides.

Final npm audits on the updated lockfile (both production-only and all dependencies) reported **zero vulnerabilities** on 28 December 2026. Registry advisory coverage is not a guarantee of application security. The demo remains private and has not been deployed publicly. No real Blob store or booking service was connected.
