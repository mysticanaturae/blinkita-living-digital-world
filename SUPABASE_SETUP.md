# BLINKITA Academy · Supabase setup

This repository contains the first database and security-policy foundation for cloud-based Academy accounts, learning records, capstone submissions, reviews and certificates.

## 1. Create the Supabase project

1. Create a project in the Supabase dashboard.
2. Choose a strong database password and keep it outside the repository.
3. In **Project Settings → API**, copy the Project URL and the anon/public key.
4. In the SQL Editor, run the complete `supabase/schema.sql` file.

## 2. Configure the frontend

Create a local `.env` file from `.env.example` and set:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Add the same two public variables to the Vercel project's Development, Preview and Production environments, then redeploy.

**Never use the Supabase `service_role` key in the browser or in a `VITE_` variable.** The anon/public key is intended for browser use only with Row Level Security enabled.

## 3. Assign reviewer access

New accounts are created with the `learner` role. A trusted administrator must deliberately change a selected profile to `reviewer` or `admin` in the Supabase dashboard. Do not allow users to choose their own role during sign-up.

## 4. Current implementation boundary

The SQL schema and frontend configuration helper are a foundation, not a live account system. The application does not yet authenticate users against Supabase, submit projects to the cloud, upload evidence files, or issue centrally verified certificates. Those features require the project URL/key, database migration, authentication UI, storage bucket policies, server-side certificate issuance and end-to-end testing.

## 5. Security checklist before launch

- Enable email confirmation and configure allowed redirect URLs.
- Configure SMTP for reliable account emails.
- Review the RLS policies in the Supabase dashboard.
- Configure backups, retention and privacy notices.
- Create a private evidence bucket with learner-owned upload paths and reviewer-only read access.
- Add server-side validation and certificate issuance; never trust client-submitted pass flags.
- Test learner, reviewer and administrator permissions with separate accounts.
