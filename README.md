# YourUpskill

The front door of the YourUpskill academy (yourupskill.com): one page that lists the ten training courses and sends
visitors to each course's own subdomain (`<key>.yourupskill.com`). Each course is its own Anvil app; this one is the hub
and the redirector. Built on [Anvil](https://anvil.works) as native
Anvil Forms (Python + HTML templates, a layout, custom components, RepeatingPanels).

- **App repo:** github.com/arkulinskis/yourupskill (branch `master`). Anvil pulls `master`.
- **Live:** https://yourupskill.com (custom domain in Anvil; DNS on Cloudflare)

## What it does

**Visitors**
- Landing: a ladder of the ten courses (hero; each rung shows the course's subdomain and opens it), a short-address
  explainer, the course list with track filters (Lead and sell, Build and test, Money and service), how the courses
  work, FAQ.
- Short addresses: `yourupskill.com/<key>` and `yourupskill.com/<alias>` answer with a 302 to
  `https://<key>.yourupskill.com/` (server routes in `server_code/Redirects.py`). `yourupskill.com/#<key or alias>`
  works too (router.py hands it to the server route).

| Course | Subdomain | Alias | .anvil.app fallback |
|---|---|---|---|
| C-Suite Coach | csuitecoach.yourupskill.com | /csuite | csuite-coach.anvil.app |
| Product Expert | productexpert.yourupskill.com | /product | productexpert.anvil.app |
| Dealcraft | dealcraft.yourupskill.com | /deals | dealcraft.anvil.app |
| Sales Objections Trainer | salesobjections.yourupskill.com | /objections | salesobjections.anvil.app |
| Marguru | marguru.yourupskill.com | /marketing | marguru.anvil.app |
| AI Expert | aiexpert.yourupskill.com | /ai | aiexpert.anvil.app |
| QA Mastery | qamastery.yourupskill.com | /qa | qa-mastery.anvil.app |
| Osinty | osinty.yourupskill.com | /osint | osinty.anvil.app |
| Master Investor | masterinvestor.yourupskill.com | /invest | master-investor.anvil.app |
| CAF Guide | cafguide.yourupskill.com | /caf | caf-guide.anvil.app |

**Admins**
- Admin -> Courses: visits per course (last 30 days, all time; one row per course per day in table `clicks`, no
  personal data) and the switch **Subdomains / .anvil.app addresses** (setting `redirect_mode`): while a course's
  subdomain isn't connected in Anvil, send people to the .anvil.app addresses so no link breaks.
- The template's admin tabs: overview, feedback inbox (old), users, demo data (demo people only).

**Adding a course:** add it to `client_code/catalog.py` (COURSES, ladder order) AND `server_code/Redirects.py`
(COURSES: alias, name, .anvil.app address), same order; the server test fails if they differ. Then a Cloudflare A
record for the subdomain and the custom domain in that course's Anvil app.

## Setting it up in Anvil (once)

1. Anvil editor: **Create app → Clone from GitHub**, paste `https://github.com/arkulinskis/yourupskill`.
2. Check the **Users** service (email + password, Continue with Google, sign-up on).
3. Accept the **Schema Mismatch** alert with **"The schema of the source code is correct"**.
4. **App Secrets**: create `admin_emails` = your email (never written in the code). Run it, sign in with **Continue with
   Google** using that email (it becomes the admin), then **Publish**.
5. Admin status report (users, rows, errors): `/_/api/admin/status` while signed in as an admin.
6. Lifetime access ($34, optional): everything stays free until you add the App Secret `stripe_secret_key`.
   Gate a paid feature with `lifetime.gate("Name")` (client) and `Lifetime.unlocked(user)` (server); review buyers
   in Admin → Lifetime sales. Steps: `APP_MAKER/money/lifetime/STRIPE_SETUP.md`.

## Working on it

See `.claude/skills/yourupskill/SKILL.md`. In short:

```
python tools/check.py                    # Anvil's validator, JS syntax, asset hashes, server tests -> ALL CHECKS PASSED
python -I tools/ui_test.py               # the real app in the Anvil App Server (Docker) driven by headless Chrome
python -I tools/ui_test.py --shots DIR   # + screenshots of every page (desktop/phone, light/dark, guest/member)
git push origin master                   # deploy
```

## Project layout

```
client_code/    catalog.py (the ten courses), startup.py, router.py, state.py, auth.py, legal.py; Layouts/Shell, Pages/*, Components/*, Items/*, Dialogs/*
server_code/    common.py, Redirects.py (routes + visit counts), Accounts.py, Admin.py, DemoData.py, Feedback.py, SchemaCheck.py, legal_server.py
theme/assets/   app.css, icons.css (generated), app-kit.js, theme.css (spinner), icon.svg + PNG icons
tools/          check.py, assets.py, build_icons.py, make_icons.py, ui_test.py + ui/, live/drive.mjs, testing/
```
