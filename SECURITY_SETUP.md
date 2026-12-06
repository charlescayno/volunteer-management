# Security setup (Google admin login + database rules)

The admin pages (`monitor.html`, `previous-logs.html`) require **Sign in with Google**, and only the Gmail accounts listed
in `ADMIN_EMAILS` (`firebase-config.js`) and in `database.rules.json` get in. Volunteer pages (`index.html`, `register.html`)
keep working without a login.

Project: `volunteer-management-f22fa`

## 1. One-time Firebase console setup
1. [Authentication > Sign-in method](https://console.firebase.google.com/project/volunteer-management-f22fa/authentication/providers): enable **Google**, pick a support email, **Save**.
2. [Authentication > Settings > Authorized domains](https://console.firebase.google.com/project/volunteer-management-f22fa/authentication/settings): **Add domain** for every address you open the admin pages from, for example:
   - `liveprod-volunteer-management.vercel.app`
   - `volunteer-management-one.vercel.app`
   - `charlescayno.github.io`
   (`localhost` is already there.)
3. [Realtime Database > Rules](https://console.firebase.google.com/project/volunteer-management-f22fa/database/volunteer-management-f22fa-default-rtdb/rules): paste `database.rules.json` and **Publish**.

## 2. Add or remove an allowed Gmail
Edit both places, then push and re-publish the rules:
- `firebase-config.js`: `const ADMIN_EMAILS = ["cfcayno@gmail.com", "other@gmail.com"];`
- `database.rules.json`: in both `.read` and `.write`, extend the list, e.g.
  `(auth.token.email === 'cfcayno@gmail.com' || auth.token.email === 'other@gmail.com')`

## 3. Test (use a private window for the signed-out checks)
- Volunteer check-in (`index.html`) and `register.html` work without any login.
- `monitor.html` signed out: only the sign-in card shows, no data.
- Sign in with an allowed Gmail: the monitor loads and a Sign out pill appears bottom right.
- Sign in with another Gmail: "not allowed", signed out again.
- `https://volunteer-management-f22fa-default-rtdb.asia-southeast1.firebasedatabase.app/auditLogs.json` in a private window: "Permission denied".

## What the rules allow
| Who | Access |
|---|---|
| Allowed Gmail accounts | Read and write everything |
| Anyone (no login) | Read `volunteers`, `comms` and a single day of `logs/<date>`; create a pending log entry; move their own active log to `pending-out`; delete a log only while it is still `pending`; create or edit volunteer profile fields (not `status` or `remarks`) |
| Everyone else | Nothing (`auditLogs`, `commsEvents`, listing all of `logs`, deleting volunteers, editing `accessId`, `timeOut`, `accessReturned`) |

Known limits:
- `volunteers` is publicly readable because check-in has to look people up, so contact numbers are visible to anyone who knows the URL.
- Anyone can read a day of `logs` if they guess the date.
- Firebase API keys are public identifiers; protection comes from these rules, not from hiding the key.

## Rollback
Publish these open rules (Realtime Database > Rules) and set `ADMIN_GATE_ENABLED = false` in `firebase-config.js`:

```json
{ "rules": { ".read": true, ".write": true } }
```
