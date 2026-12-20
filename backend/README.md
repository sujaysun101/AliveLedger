# AliveLedger backend

The Kotlin/Spring Boot backend for AliveLedger, built to the stack
audit of Dec 18, 2026 (section 4.18). It sits beside the existing
Next.js app, which stays as it is for now. This backend is where the
ledger lives, because a finance ledger needs a database that can
refuse to rewrite history.

## What this slice does

- Append-only ledger. Entries are inserted, never updated or deleted.
  The database enforces this with Postgres triggers, so no application
  bug or ad-hoc SQL session can rewrite an entry.
- Corrections are reversing entries. The original stays untouched, and
  an entry can be reversed at most once.
- Money is integer minor units (cents), never floats. Balances are a
  projection: a fold over the entry stream, reproducible from the
  entries alone at any time.
- Errors are RFC 9457 problem details with one stable machine-readable
  code added.
- The frontend for this backend is a Nuxt app, scheduled as the next
  slice. This slice is the API and the ledger core.

## Run it

You need JDK 21, Maven, and a Postgres database. Configuration comes
from the environment:

    ALIVELEDGER_DB_URL=jdbc:postgresql://localhost:5432/aliveledger
    ALIVELEDGER_DB_USERNAME=aliveledger
    ALIVELEDGER_DB_PASSWORD=...

    mvn spring-boot:run

Flyway applies the migrations on startup. The API is under /api/v1,
with OpenAPI docs at /api/docs.

## Tests

    mvn test

The integration tests run against a real Postgres database named
aliveledger_test (override with ALIVELEDGER_TEST_DB_URL). The audit's
default for JVM integration tests is Testcontainers; this first slice
was built in an environment without Docker, so the tests point at a
local Postgres 16 instead. Same migrations, same triggers, same SQL.

The suite proves: a balance is the fold of its entries, a reversal
restores the balance and cannot be repeated, the database itself
refuses UPDATE and DELETE on ledger entries, and the balance invariant
holds over 200 random entries.
