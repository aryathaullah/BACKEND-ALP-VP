# CanIBuy API

Backend for the CanIBuy app (Express, TypeScript, Prisma, PostgreSQL), following the structure of the Visual Programming hands-on project.

## Setup

```sh
pnpm install
cp .env.example .env
pnpm prisma:migrate
pnpm prisma:seed
pnpm dev
```

Swagger docs: http://localhost:3000/docs

Demo account (from `prisma/seed.ts`): `demo@canibuy.app` / `canibuy-demo`

## Database

| Table | Used by |
|---|---|
| `User` | Auth, Profile (name, currency, allowance day, emergency reserve, notifications) |
| `Transaction` | Activity, Add Transaction, bank notifications (type, amount, description, category, date, source, externalId) |
| `UpcomingPayment` | Upcoming, Add Payment (name, amount, due date, status, icon) |

## Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` | Get an access token |
| GET | `/budget/today` | Safe-to-spend prediction for today |
| POST | `/budget/simulate` | Check whether a purchase is affordable (`{ "price": 50000 }`) |
| GET | `/transactions` | List transactions, newest first (`?type=EXPENSE&from=&to=&limit=50&offset=0`) |
| GET | `/transactions/summary` | Total income, expense, balance and the latest transactions (`?from=&to=&recent=5`) |
| GET | `/transactions/:id` | Get one transaction |
| POST | `/transactions` | Create a transaction (`{ "type": "EXPENSE", "amount": 20000, "description": "Kopi", "category": "Food", "date": "2026-12-07T13:45:00+07:00" }`). Bank notifications also send `source` (parser id, e.g. `"bca"`) and `externalId`; sending the same `externalId` again returns the saved one with `200` instead of creating a duplicate |
| PATCH | `/transactions/:id` | Update some fields of a transaction |
| DELETE | `/transactions/:id` | Delete a transaction |
| GET | `/upcoming-payments` | List upcoming payments, soonest first, with `total` and `totalAmount` |
| GET | `/upcoming-payments/:id` | Get one upcoming payment |
| POST | `/upcoming-payments` | Create one (`{ "name": "Rent / Kos", "amount": 800000, "dueDate": "2026-12-20", "status": "Planned", "icon": "home" }`) |
| PATCH | `/upcoming-payments/:id` | Update some fields |
| DELETE | `/upcoming-payments/:id` | Delete one |
| GET | `/profile` | The signed-in user's name, email, currency, allowance day, emergency reserve, notifications |
| PATCH | `/profile` | Update some of those fields (`{ "allowanceDay": 25 }`) |
| GET | `/health` | `{ "status": "ok" }`, no token needed |

All routes except `/auth`, `/health` and `/docs` need `Authorization: Bearer <accessToken>`.

## How the prediction works

1. Free money = balance − upcoming payments before the next allowance − emergency reserve.
2. Daily spending from the last 90 days trains a multiple linear regression model (features: weekday, day of the allowance cycle).
3. The model is checked against a simple average on the last 7 days; whichever is more accurate is used. Users with less than 21 days of history use the average.
4. The model predicts spending for each remaining day. Today's safe-to-spend is today's share of the free money, and the projected end balance is free money minus predicted spending.

## Connecting the Android app

The app uses `http://localhost:3000/`. Forward the port to the emulator or a USB-connected phone:

```sh
adb reverse tcp:3000 tcp:3000
```
