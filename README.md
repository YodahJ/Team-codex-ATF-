# Todo Lists – Warm-up Exercise

A simple, production-ready to-do list web app with user accounts.

## What was built

- **Authentication**: Sign up / log in / log out with email + password. Sessions persist across page refreshes. Signed-out users are redirected to the login page. Clear error messages for wrong credentials, duplicate accounts, and empty fields.
- **Lists**: Create, rename, delete (with confirmation). Users only see their own lists.
- **Items**: Add, edit text, toggle done/not-done, delete. Done items are struck through and moved to the bottom. Each list shows the number of open items.
- **Data**: Everything is stored on the server (Supabase Postgres). Logging in from another browser/device shows the same data. Row Level Security prevents one user from reading or modifying another user’s data.

## Stack

| Layer        | Technology                          |
|--------------|-------------------------------------|
| Framework    | Next.js 15 (App Router)             |
| Language     | TypeScript                          |
| Styling      | Tailwind CSS                        |
| Auth + DB    | Supabase (Auth + PostgreSQL)        |
| Hosting      | Vercel (recommended)                |

## Prerequisites

- Node.js 18+
- A free [Supabase](https://supabase.com) account
- A free [Vercel](https://vercel.com) account (for deployment)

## Local development

### 1. Clone & install

```bash
git clone <your-repo-url>
cd todo-app
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → New project
2. Wait for the project to finish provisioning
3. Go to **Project Settings → API** and copy:
   - Project URL
   - `anon` public key

### 3. Create the database tables

1. In the Supabase dashboard go to **SQL Editor → New query**
2. Paste the contents of `supabase-schema.sql` and run it
3. (Optional but recommended) Under **Authentication → Providers → Email**:
   - Disable “Confirm email” so users can sign in immediately after signing up

### 4. Environment variables

Create a file named `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deployment (Vercel)

1. Push the repo to GitHub / GitLab / Bitbucket
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → Import the repo
3. Add the same two environment variables (`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
4. Click **Deploy**

The live HTTPS URL will be shown after the build finishes.

> The app stays up as long as the Vercel project and Supabase project remain active (both free tiers are sufficient for this exercise).

## Test account

After deploying, create a test account (or use the one below if you seed it):

```
Email:    judge@example.com
Password: JudgeTest123!
```

Create at least one list with a mix of open and done items so judges can start immediately.

## Security notes

- Passwords are never stored in plain text (handled by Supabase Auth / bcrypt)
- Secrets and API keys are kept out of the repository (only public anon key is used client-side; RLS protects data)
- All traffic is over HTTPS (Vercel + Supabase enforce this)
- Row Level Security policies ensure users can only access their own lists and items, even if they craft API requests or edit URLs

## Known issues / limitations

- Email confirmation is disabled for convenience during the warm-up (re-enable for production)
- No password-reset flow (stretch goal)
- No drag-and-drop reordering (stretch goal)
- No dark mode toggle (stretch goal)

## Project structure

```
todo-app/
├── src/
│   ├── app/
│   │   ├── login/page.tsx      # Login page
│   │   ├── signup/page.tsx     # Sign-up page
│   │   ├── page.tsx            # Protected dashboard (server component)
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   └── Dashboard.tsx       # Main interactive UI
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts       # Browser Supabase client
│   │   │   └── server.ts       # Server Supabase client
│   │   └── types.ts
│   └── middleware.ts           # Auth protection + session refresh
├── supabase-schema.sql         # Database schema + RLS policies
└── README.md
```

## License

MIT
