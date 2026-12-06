# Security setup (admin login + database rules)

The admin pages (`monitor.html`, `previous-logs.html`) can require an email/password sign-in, and `database.rules.json`
makes the database enforce it. Volunteer pages (`index.html`, `register.html`) keep working without a login.

Order matters. Do these in order, otherwise you can lock yourself out.

## 1. Create the admin user
Firebase console > Authentication > Sign-in method > enable **Email/Password**, then Users > **Add user**
(use your own email and a strong password).

## 2. Turn the gate on in the site
Edit `firebase-config.js`:

```js
const ADMIN_GATE_ENABLED = true;
const ADMIN_EMAIL = "you@example.com";   // same email as the admin user
```

Commit and push (the Vercel copy redeploys automatically). Open `monitor.html`: it now shows a sign-in card.
Sign in once and confirm the monitor loads and the "Sign out" pill appears bottom right.

## 3. Publish the rules
Firebase console > Realtime Database > **Rules**. Paste the contents of `database.rules.json`, replacing both
`REPLACE_WITH_ADMIN_EMAIL` with the same admin email, then **Publish**.

## 4. Test (use a private/incognito window for the signed-out checks)
- Volunteer check-in (`index.html`): scan, pick segment, request time-in, request time-out. All work.
- `register.html`: register a new person and edit an existing one. Both work.
- `monitor.html` signed out: only the sign-in card shows; no data.
- Open `https://<database-url>/volunteers.json` signed out: readable (needed for check-in). `/logs.json` and `/auditLogs.json` return "Permission denied".
- Signed in as admin: confirm a pending time-in, force time-out, mark an access card returned, Previous Logs and Excel export all work.

## What the rules allow
| Who | Access |
|---|---|
| Admin (the email above) | Read and write everything |
| Anyone (no login) | Read `volunteers`, `comms` and a single day of `logs/<date>`; create a pending log entry; move their own active log to `pending-out`; delete a log only while it is still `pending`; create or edit volunteer profile fields (not `status` or `remarks`) |
| Everyone else | Nothing (`auditLogs`, `commsEvents`, listing all of `logs`, deleting volunteers, editing `accessId`, `timeOut`, `accessReturned`) |

Known limits:
- `volunteers` is publicly readable because check-in has to look people up, so contact numbers are visible to anyone who knows the URL. Moving contact info to an admin-only path would be the next step.
- Anyone can read a day of `logs` if they guess the date.
- Firebase API keys are public identifiers; protection comes from these rules, not from hiding the key.

## Rollback
If something breaks, paste these open rules in the console (Realtime Database > Rules > Publish) and set
`ADMIN_GATE_ENABLED = false`:

```json
{ "rules": { ".read": true, ".write": true } }
```
