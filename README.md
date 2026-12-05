# Library Management System

NestJS + Prisma + PostgreSQL backend for a library's book catalog.

## Setup

```bash
cd api
npm install
npm install @nestjs/config @nestjs/jwt @nestjs/passport @nestjs/mapped-types passport passport-jwt bcrypt class-validator class-transformer
npm install -D @types/passport-jwt @types/bcrypt
cp .env.example .env        # then set DATABASE_URL to your hosted Postgres
npx prisma migrate dev --name init
npx prisma db seed
```

Add this to `api/package.json` so `db seed` works:

```json
"prisma": { "seed": "ts-node prisma/seed.ts" }
```

## API Endpoints

| Method | Route | Access |
|---|---|---|
| POST | `/auth/register` | public (creates a PATRON, returns `{ user, access_token }`) |
| POST | `/auth/login` | public, returns `{ access_token }` |
| GET | `/genres`, `/genres/:id` | public |
| POST / PATCH / DELETE | `/genres`, `/genres/:id` | LIBRARIAN |
| GET | `/books?genreId=&search=&page=&limit=` | public |
| GET | `/books/:id` | public |
| POST / PATCH / DELETE | `/books`, `/books/:id` | LIBRARIAN |
| POST | `/borrow-requests` | logged in |
| GET | `/borrow-requests/mine` | logged in |
| GET | `/borrow-requests?status=` | LIBRARIAN |
| PATCH | `/borrow-requests/:id` | LIBRARIAN (approve, reject, mark returned) |
| GET | `/spaces` | public |
| POST | `/bookings` | logged in (409 on overlap) |
| GET | `/bookings/mine` | logged in |
| GET | `/bookings` | LIBRARIAN |
| PATCH | `/bookings/:id/cancel` | owner or LIBRARIAN |

Send the token as `Authorization: Bearer <token>`. Import `docs/postman_collection.json`
into Postman; "Login (librarian)" saves the token to the `{{token}}` variable for you.
Seeded dev accounts: `librarian@library.test` and `patron@library.test`
(password `ChangeMe123!`, or whatever `SEED_PASSWORD` is set to when seeding).

## Schema Decisions

**Why Book references Genre instead of embedding it.**
`Book` holds a `genreId` foreign key with a `@relation` to `Genre`, rather than
storing the genre's data inside each book row. Reasons:

- **Single source of truth.** A genre's name lives in exactly one row. Renaming
  "Sci-Fi" to "Science Fiction" is one update, not a rewrite of every book.
- **No inconsistency.** Embedded strings drift ("Mystery", "mystery", "Mysteries").
  A foreign key guarantees every book points to a genre that actually exists.
- **Genres are queried on their own.** We list genres, count books per genre, and
  filter books by genre. With a separate table this is a simple indexed join;
  embedding would force scanning and de-duplicating every book.
- **Referential integrity.** PostgreSQL rejects a book with a bad `genreId` and
  blocks deleting a genre that still has books.

**Other decisions**

- `Role` is a Prisma enum (`PATRON`, `LIBRARIAN`) so invalid roles can't be stored;
  new users default to `PATRON`.
- `@@index([genreId])` speeds up "books in this genre" queries.
- `isbn` is unique, so the same title can't be catalogued twice by accident; `totalCopies` tracks stock per title.
- `User.password` stores only a bcrypt hash. Public registration always creates a `PATRON`; LIBRARIAN accounts are created by seeding or directly in the database.

**Stretch: Review model.** `Review` links `Book` and `User` (many-to-one each),
with `@@unique([bookId, userId])` so a user can review a book only once.
Deleting a book or user cascades to their reviews.

## Prisma vs. a Document Database

In a document database like MongoDB my instinct would be to nest the genre (or
even reviews) inside the book document. In Prisma the schema is declared up
front and relations are explicit, so the database enforces what a document store
leaves to application code. Changing the shape means a migration, which is more
ceremony but catches mistakes early.

## Borrowing, Fines and Bookings

- **Borrow flow:** `PENDING` → `APPROVED` (sets `dueDate` = now + `LOAN_PERIOD_DAYS`, default 14)
  → `RETURNED`. A pending request can also be `REJECTED`. Other transitions return 400.
  Approval returns 409 if every copy of the book is already on loan.
- **Fines:** on `RETURNED`, `fineAmount = calculateFine(dueDate, returnedAt, FINE_RATE_PER_DAY)`
  (default 0.5 per day). Days are counted on the UTC calendar, so returning any time on the due date
  is free. `calculateFine` is a pure function with Jest tests in `fine-calculator.spec.ts`.
  Librarians may send `returnedAt` (ISO date) with `RETURNED` to record a return that happened earlier.
- **Booking conflicts:** `POST /bookings` runs a `findFirst` for a `CONFIRMED` booking on the same
  space whose range overlaps (`startTime < newEnd` and `endTime > newStart`) and returns 409 if found.
  It runs inside a Serializable transaction so two simultaneous requests can't both pass the check.
  Back-to-back bookings (one ends exactly when the next starts) are allowed.
- **Migrate and seed:** `npx prisma migrate dev --name add_borrowing_and_bookings`, then
  `npx prisma db seed` (adds six sample spaces). Run tests with `npm test` in `api/`.
