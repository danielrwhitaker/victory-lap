# Database setup

Set `DATABASE_URL` to a PostgreSQL connection string before running migrations or seed scripts.

Example:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/runclub?schema=public"
```

Then run:

```bash
npm run db:generate
npm run db:migrate -- --name init
npm run build
npm run db:seed
```
