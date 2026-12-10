# Trip Mate - Phase 1

Existing visual design retained. This phase connects:
- Account registration (existing Supabase Auth + database trigger)
- Login with Supabase Auth
- Authenticated Home page (redirects to login if signed out)
- Current user's profile name from `public.profiles`
- Logout through Supabase Auth
- Password reset email and password update through Supabase Auth

## Run
Open the folder in VS Code and use Live Server. Do not open HTML with `file://`.

## Supabase
The existing `js/supabase.js` contains the project URL and browser-safe publishable key.
Never place a `service_role` or secret key in frontend files.

Required `profiles` policies:
- SELECT: `auth.uid() = id`
- UPDATE: `auth.uid() = id`
The signup trigger creates the profile row after a new auth user is created.

## Password reset setup
In Supabase Dashboard > Authentication > URL Configuration, add your local Live Server URL
(e.g. `http://127.0.0.1:5500`) to Redirect URLs. The password reset email redirects back
to `forgot-password.html`.

## Still to build
Search/recruitment, applications/host approval, matches/chat, cost calculator, travel gacha,
personality test, common-interest matching, digital passport, missions, safety/report/block,
verification/video call, notifications, Pro plan/admin.
