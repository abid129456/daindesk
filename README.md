# DineDesk

DineDesk is a single-restaurant management and self-service ordering application built with Next.js App Router, TypeScript, Prisma, MongoDB, Auth.js, and Tailwind CSS.

## Implemented features

- Staff sign-in with ADMIN and CHEF roles, active-account checks, and database-backed authorization for protected pages and server actions.
- Staff JWT sessions expire after 12 hours and are invalidated when the account is changed, deactivated, or its role changes.
- Admin management for menu categories, menu items, variants, restaurant tables, reservations, staff accounts, and orders.
- Server-validated kiosk ordering with database prices, order snapshots, cash-at-counter payments, and private order-tracking tokens.
- Cloudinary menu-image uploads restricted to JPEG, PNG, and WebP with a 5 MB file limit.
- Admin cash collection with collector and collection timestamp records.
- Reservation approval and table assignment with capacity and overlap checks.
- Operational dashboard analytics, paginated order/reservation/staff lists, Chef kitchen display, public order tracking, and pickup display.
- MongoDB-backed fixed-window rate limits for staff login, public reservation submissions, kiosk table validation, and kiosk checkout.

## Payments

Only cash-at-counter collection is implemented. bKash and Nagad payment statuses are not connected to provider APIs. DineDesk does not create a hosted checkout, verify callbacks, reconcile gateway transactions, or mark these payments paid. Do not enable bKash or Nagad as real checkout options until provider onboarding, credentials, callback verification, and reconciliation are implemented.

### Provider onboarding needed for a future integration

For bKash, obtain an approved Payment Gateway merchant account and the merchant's server credentials from bKash. Configure server-only `BKASH_BASE_URL`, `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD`, and a public HTTPS callback URL (`BKASH_CALLBACK_URL`). Use the sandbox endpoint and credentials only for sandbox tests; obtain the production endpoint/credentials from merchant onboarding. The backend must create and execute payments, verify provider state server-side (including querying uncertain outcomes), and process authenticated callbacks before updating payment records. See the [official bKash checkout flow](https://developer.bka.sh/docs/checkout-url-process-overview) and [API references](https://developer.bka.sh/docs/create-payment-2).

Nagad's integration guide and credentials are provided to onboarded merchants rather than published as a complete public API reference. Contact Nagad for an e-commerce merchant account, environment-specific API guide/base URL, merchant ID, key/certificate requirements, callback registration, and server-IP allowlisting. The current `.env.example` names include `NAGAD_BASE_URL`, `NAGAD_MERCHANT_ID`, `NAGAD_MERCHANT_PUBLIC_KEY`, `NAGAD_MERCHANT_PRIVATE_KEY`, `NAGAD_PG_PUBLIC_KEY`, `NAGAD_SERVER_IP`, and `NAGAD_CALLBACK_URL`; confirm the exact key material and required names against the merchant's supplied guide before implementing. No Nagad provider adapter is currently active. See [Nagad merchant integration details](https://wordpress.com/plugins/nagad-payment-gateway) for the need to obtain merchant integration details and register the callback with Nagad.

## Requirements

- Node.js 20 or newer and npm.
- MongoDB with replica-set transaction support (MongoDB Atlas is suitable).
- Cloudinary account for menu image uploads.

## Local setup

1. Install dependencies: `npm.cmd install`.
2. Copy `.env.example` to `.env` and fill the required local values. Never commit `.env` or expose secret values in client-side code.
3. Generate Prisma Client: `npm.cmd run db:generate`.
4. Validate the data model: `npm.cmd run db:validate`.
5. Apply the current Prisma model to the configured MongoDB database: `npm.cmd run db:push`.
6. Seed the initial Admin account and default tables: `npm.cmd run db:seed`.
7. Start development: `npm.cmd run dev`.

The seed script requires `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD`. Running it again updates the matching Admin's name/password and reactivates that account; protect the seed environment accordingly. Existing seeded tables are preserved by the seed upsert.

## Environment variable names

Required for normal operation:

- `DATABASE_URL` — MongoDB connection string with transaction support.
- `AUTH_SECRET` — Auth.js signing secret.
- `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` — application URLs for the environment.
- `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` — initial seed account only.

Required for menu image upload:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET` — server-side only; never expose through `NEXT_PUBLIC_*`.

Optional integrations/configuration:

- `RESEND_API_KEY`, `EMAIL_FROM` — reservation email delivery.
- `PAYMENT_DEFAULT_CURRENCY` — defaults to BDT; does not activate a gateway.
- `BKASH_BASE_URL`, `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD` — reserved for future bKash integration; not currently consumed by a payment adapter.
- `NAGAD_BASE_URL`, `NAGAD_MERCHANT_ID`, `NAGAD_MERCHANT_PUBLIC_KEY`, `NAGAD_MERCHANT_PRIVATE_KEY`, `NAGAD_PG_PUBLIC_KEY`, `NAGAD_SERVER_IP`, `NAGAD_CALLBACK_URL` — reserved for future Nagad integration; confirm which key material and IP settings apply from Nagad onboarding. These are not currently consumed by a payment adapter.
- `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER`, `NEXT_PUBLIC_PUSHER_KEY`, `NEXT_PUBLIC_PUSHER_CLUSTER` — legacy example settings; live updates currently use polling and these variables are not used by the application.

Rate limiting uses the configured MongoDB database and does not need another service. Production ingress must set trusted client IP forwarding headers (`x-real-ip` or `x-forwarded-for`) and must not accept spoofed values from the public client.

## Development and validation commands

- `npm.cmd run dev` — development server.
- `npm.cmd run typecheck` — TypeScript validation.
- `npm.cmd run lint` — ESLint across the project.
- `npm.cmd test` — focused automated tests for reservation rules, payment/cancellation rules, session authorization, and table-status reconciliation.
- `npm.cmd run build` — production build.
- `npm.cmd run start` — serve a production build.
- `npm.cmd run db:generate` — generate Prisma Client.
- `npm.cmd run db:validate` — validate Prisma schema.
- `npm.cmd run db:push` — synchronize the schema with MongoDB.
- `npm.cmd run db:seed` — seed the Admin account and default tables.
- `npm.cmd run db:studio` — open Prisma Studio.

## Production deployment checklist

1. Use Node.js 20+ and configure a MongoDB deployment that supports transactions (replica set or Atlas). Confirm the application database user can perform required reads/writes and create the rate-limit TTL index during application startup.
2. Set production `DATABASE_URL`, `AUTH_SECRET`, `NEXTAUTH_URL`, and `NEXT_PUBLIC_APP_URL`. Use HTTPS URLs and a newly generated, private Auth.js secret. Do not reuse development credentials.
3. Configure server-only `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`; verify the Cloudinary account and upload preset/account settings. Never expose the API secret through a `NEXT_PUBLIC_` variable.
4. If reservation email is enabled, configure `RESEND_API_KEY` and a verified sender in `EMAIL_FROM`. Email delivery is optional; reservation persistence does not depend on pretending an email was sent.
5. Provision the initial Admin with `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` only for a controlled seed run. Restrict access to these values and remove them from the runtime environment afterward where possible.
6. Ensure the public ingress overwrites trusted client IP headers (prefer `x-real-ip`); do not pass through attacker-supplied forwarding headers. MongoDB-backed rate limiting requires the configured database and index permissions. Verify this behavior in the target hosting environment.
7. Run `npm.cmd run db:generate`, `npm.cmd run db:validate`, and review the intended database before `npm.cmd run db:push`. Seed only when intended. Back up production data before any schema synchronization.
8. Run `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build`; then deploy the build and verify `/api/health` reports database connectivity.
9. Perform authenticated Admin/Chef and customer-flow smoke tests in the deployed environment, including upload, reservation, kiosk checkout, cash collection, and displays. Keep cash as the only active payment method until official merchant onboarding, provider documentation, server credentials, verified callbacks, and reconciliation are implemented for bKash/Nagad.
10. Configure platform backups, monitoring, log retention, and a rollback procedure. The health endpoint checks database connectivity only; it is not a complete monitoring or readiness system.

The automated test command currently covers the high-risk pure business rules listed above. It does not replace browser-based or database-backed end-to-end testing.
