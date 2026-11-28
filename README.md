# KeepNote (Google Keep Clone)

React (Vite) frontend · Node.js/Express backend · Supabase (PostgreSQL + Auth) database.

## 1. Create the Supabase database
1. Go to https://supabase.com, create a free project.
2. Open **SQL Editor > New query**, paste everything from `supabase/schema.sql`, click **Run**.
3. (For easy testing) **Authentication > Providers > Email**: turn **off** "Confirm email".
4. **Project Settings > API**: copy the Project URL, the `anon` key and the `service_role` key.

## 2. Add your keys
```
server/.env.example  ->  server/.env   (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
client/.env.example  ->  client/.env   (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
```
Never put the `service_role` key in the client.

## 3. Run
Needs Node 18+.
```
npm run setup     # installs root, server and client packages
npm run dev       # API on :5000, website on :5173
```
Open http://localhost:5173, sign up, and add notes.

## 4. Show the database (Supabase)
Supabase dashboard > **Table Editor > notes** to see the saved rows, and **Authentication > Users** to see accounts.

## Features
Email signup/login · text notes and checklists · colors · pin · labels · reminders · search · archive · trash (restore / delete forever) · dark mode · responsive layout · per-user data with Row Level Security.

## API (all need `Authorization: Bearer <supabase token>`)
| Method | Route | Purpose |
|---|---|---|
| GET | /api/notes?view=notes\|archive\|trash&q=&label= | list notes |
| POST | /api/notes | create |
| PATCH | /api/notes/:id | update (pin, archive, trash, edit...) |
| DELETE | /api/notes/:id | delete forever |
| DELETE | /api/notes | empty trash |
