# Admin + Data Roadmap

## 1) Data layer

Cloudflare D1 (binding `DB`), one table of JSON documents per collection. See `lib/db.ts` and `migrations/`.

## 2) Admin UI scope (phase-based)

### Phase A (done)
- UI for project/company management.
- UI table for centralized contact history preview.
- Readiness checklist for Vercel-focused review.

### Phase B (done)
- Route protection (`/admin`) now uses better-auth session cookies (see `middleware.ts`, `lib/auth/admin.ts`).
- Authenticated API endpoints shipped for both projects and companies:
  - `app/api/admin/companies/route.ts`, `app/api/admin/companies/[id]/route.ts`
  - `app/api/companies/route.ts`, `app/api/companies/[id]/route.ts`
  - Equivalent project endpoints, all guarded by `requireAdmin()`.
- Image uploads on the project/company edit forms (`components/admin/gallery-uploader.tsx`) go through Cloudflare R2 (`lib/r2.ts`) — this requires `CLOUDFLARE_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, and `R2_PUBLIC_URL` to be set in `.env`, or the upload step fails silently while the rest of the form still saves.
- `GET /api/admin/messages` for inbox table also shipped.

### Phase C
- Add optimistic updates with TanStack Query.
- Add audit fields (`createdBy`, `updatedBy`, `archivedAt`).

## 3) Contact message storage shape

Suggested document shape for `contactMessages`:

```json
{
  "_id": "ObjectId",
  "name": "Jane Doe",
  "email": "jane@example.com",
  "subject": "Freelance inquiry",
  "message": "...",
  "source": "portfolio-contact-form",
  "status": "new",
  "receivedAt": "2026-02-14T10:35:00.000Z"
}
```

## 4) Vercel readiness checklist

- Keep server-only secrets in Vercel env vars.
- Ensure `npm run build` passes locally before deploy.
- Use runtime-safe defaults for optional backend modules until full wiring is complete.
