# twod-live-api

2D Live + 3D only. No image upload, chat, cards, sliders, dreams, Thai lotto or push notifications.

## Run
```bash
cp .env.example .env        # fill in MONGO_URI and the two JWT secrets
npm install
npm run seed:admin          # only on a fresh DB (existing admins keep working)
npm start                   # production: cluster + sticky sessions (node cluster.js)
npm run dev                 # single process with nodemon
npm test                    # smoke tests (DB is stubbed)
```

## Routes  (base: `/api/v1`)

### Public (read-only, rate limited)
| Method | Path | Old path |
|---|---|---|
| GET  | `/bootstrap` | `GET /config` |
| GET  | `/2d/live` | `GET /twod/live` |
| GET  | `/2d/latest` | `GET /twod/latest` |
| GET  | `/2d/results` | `GET /twod` |
| GET  | `/2d/results/:id` | `GET /twod/:id` |
| GET  | `/2d/stats/frequency` | `GET /twod/frequency` |
| GET  | `/2d/stats/missing` | `GET /twod/miss-numbers` |
| POST | `/2d/search/by-month` | `POST /twod/by-year` |
| POST | `/2d/search/by-dates` | `POST /twod/by-date` |
| GET  | `/3d/results` | `GET /threed` |
| GET  | `/3d/results/:id` | `GET /threed/:id` |
| POST | `/3d/search/by-year` | `POST /threed/by-year` |
| POST | `/3d/search/by-date` | `POST /threed/by-date` |
| GET  | `/market-holidays` , `/market-holidays/:id` | `GET /set-holiday` |

### Admin (`Authorization: Bearer <token>`, everything under `/admin` except login/refresh)
| Method | Path | Old path |
|---|---|---|
| POST  | `/admin/auth/login` | `POST /auth/login` |
| POST  | `/admin/auth/refresh` | `POST /auth/re-generate-new-token` |
| GET   | `/admin/auth/me` | `POST /auth/profile` |
| PATCH | `/admin/auth/account` | `PATCH /auth/update` |
| POST  | `/admin/auth/admins` | `POST /auth/create-admin` |
| POST  | `/admin/2d/results` | `POST /twod` |
| PATCH / DELETE | `/admin/2d/results/:id` | `PATCH / DELETE /twod/:id` |
| POST  | `/admin/2d/live/quick-set` | `POST /twod/quick-update` |
| POST  | `/admin/2d/live/custom-set` | `POST /twod/custom-update` |
| POST  | `/admin/2d/live/tw` | `POST /twod/tw-update` |
| POST  | `/admin/2d/live/modern-internet` | `POST /twod/set-modern-internet` |
| POST  | `/admin/3d/results` | `POST /threed` |
| PATCH / DELETE | `/admin/3d/results/:id` | `PATCH / DELETE /threed/:id` |
| POST  | `/admin/market-holidays` | `POST /set-holiday` |
| POST  | `/admin/market-holidays/import` | `POST /set-holiday/import` |
| PATCH / DELETE | `/admin/market-holidays/:id` | `PATCH / DELETE /set-holiday/:id` |

Socket.IO: namespace `/socket`, event `live` (unchanged).

## Security model
* `routes/admin/index.js` applies rate-limit + `requireAdmin` + audit log **once** to the whole admin tree.
* `requireAdmin` verifies the JWT (HS256, issuer, `use` claim) and re-reads the admin from the DB, so a
  password change (`token_version`++) or deleted admin invalidates old tokens immediately.
* Every body/query goes through a Joi schema; unknown fields are stripped (no mass-assignment).
* Startup refuses weak / identical JWT secrets (`ALLOW_WEAK_SECRETS=true` overrides temporarily).
