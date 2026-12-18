# YourUpskill

The front door of the YourUpskill academy (yourupskill.com): one page that lists the eighteen courses and sends
visitors to each course's own subdomain (`<key>.yourupskill.com`), or to its own domain for the three that kept one
(parapeet.com, spokenmiles.com, topameal.com). Each course is its own Anvil app; this one is the hub
and the redirector. Built on [Anvil](https://anvil.works) as native
Anvil Forms (Python + HTML templates, a layout, custom components, RepeatingPanels).

- **App repo:** github.com/arkulinskis/yourupskill (branch `master`). Anvil pulls `master`.
- **Live:** https://yourupskill.com (custom domain in Anvil; DNS on Cloudflare)

## What it does

**Visitors**
- Landing, "The Journey" (2026-12-18, Sunset colours, always dark): the eighteen courses as stops on four legs,
  everyday life first and the boardroom last (Speak, sing, cook and love; Money and service; Build and test; Lead and sell),
  while two 3D travellers on a glowing platform change outfits as you scroll: onesies, weekend tees, smart casual,
  office wear, suits. They wave after each change and when clicked ("Say hi"). Copy: every course is free for now
  (prices may come later), for a great career and a good life, more courses on the way. Also a "pick your difficulty"
  table, FAQ and an outfit dock with five pips that jump to each leg. Every stop links through the hub redirect.
  Redesigned later on 2026-12-18: hero (headline, two-line pitch, "Explore the skills" + "Meet the travellers", one
  facts line), "Explore the skills" with a four-leg index (skills count + the outfit each leg unlocks), course cards
  coloured by their leg (name, level numeral, topic, line, who it's for, "Start course" + address), How it works
  (three steps with small line drawings), Your personal journey (try on any of the five outfits; collected shapes
  counter), Why YourUpskill, final call. The scene is calmer: fewer floating shapes, a low dark plinth, contact shadows,
  a ring of light on each level-up, travellers larger; hovering a card lifts its 3D shape.
  Skill looks: collecting a course's shape puts something from that skill on the nearer traveller (headphones,
  headset, beret, chef's hat, crown, sunglasses, gold glasses, AR visor, briefcase, magnifier), kept through outfits.
  The 3D: theme/assets/journey3d.js + bundled three.js 0.170 + ten models yu-<guy|girl>-<1..5>.glb (about 2.7 MB each,
  only the current and next outfit load), made in Blender by blender-studio/ride/build.py.
- Short addresses: `yourupskill.com/<key>` and `yourupskill.com/<alias>` answer with a 302 to
  `https://<key>.yourupskill.com/`, or `https://<own domain>/` for own-domain courses (server routes in `server_code/Redirects.py`). `yourupskill.com/#<key or alias>`
  works too (router.py hands it to the server route).

| Course | Address | Alias | .anvil.app fallback |
|---|---|---|---|
| PowerPipes | powerpipes.yourupskill.com | /sing | powerpipes.anvil.app |
| Parapeet | parapeet.com (own domain) | /phrases | none, always the domain |
| Spoken Miles (key sayback) | spokenmiles.com (own domain) | /drive | none, always the domain |
| Topameal | topameal.com (own domain) | /dinner | none, always the domain |
| Twoinlove | twoinlove.yourupskill.com | /love | twoinlove.anvil.app |
| Master Investor | masterinvestor.yourupskill.com | /invest | master-investor.anvil.app |
| Business Buddy | businessbuddy.yourupskill.com | /business | business-buddy.anvil.app |
| CAF Guide | cafguide.yourupskill.com | /caf | caf-guide.anvil.app |
| AI Expert | aiexpert.yourupskill.com | /ai | aiexpert.anvil.app |
| QA Mastery | qamastery.yourupskill.com | /qa | qa-mastery.anvil.app |
| Jev Buddy | jevbuddy.yourupskill.com | /jev | jev-buddy.anvil.app |
| Osinty | osinty.yourupskill.com | /osint | osinty.anvil.app |
| Product Expert | productexpert.yourupskill.com | /product | productexpert.anvil.app |
| Dealcraft | dealcraft.yourupskill.com | /deals | dealcraft.anvil.app |
| Sales Objections Trainer | salesobjections.yourupskill.com | /objections | salesobjections.anvil.app |
| Marguru | marguru.yourupskill.com | /marketing | marguru.anvil.app |
| MrBigStage | mrbigstage.yourupskill.com | /speaking | mrbigstage.anvil.app |
| C-Suite Coach | csuitecoach.yourupskill.com | /csuite | csuite-coach.anvil.app |

**Admins**
- Admin -> Courses: visits per course (last 30 days, all time; one row per course per day in table `clicks`, no
  personal data) and the switch **Subdomains / .anvil.app addresses** (setting `redirect_mode`): while a course's
  subdomain isn't connected in Anvil, send people to the .anvil.app addresses so no link breaks. Own-domain courses
  always go to their domain, whatever the switch says.
- The template's admin tabs: overview, feedback inbox (old), users, demo data (demo people only).

**Adding a course:** add it to `client_code/catalog.py` (COURSES, journey order; `"free": True` while everything is free) AND `server_code/Redirects.py`
(COURSES: alias, name, own domain or None, .anvil.app address or None), same order; the server test fails if they
differ. A course on a subdomain: `"home": None` in catalog.py, a Cloudflare A record for the subdomain and the custom
domain in that course's Anvil app. A course that keeps its own domain: `"home": "<domain>"` in catalog.py and the
domain (no .anvil.app address) in Redirects.py.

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

<!-- libraries:start -->
## Libraries and outside services

What this project uses besides its own code. Generated by `APP_MAKER/tools/libraries.py`; to change it, edit `APP_MAKER/libraries/catalog.py` and re-run the script.

| Name | How it gets in | Used here for |
|---|---|---|
| [three.js](https://threejs.org) r170 | Copied into the app | Draws 3D scenes in the browser: shapes, lights, cameras, textures and VR. |
| [Stripe Payment Links](https://stripe.com/payments/payment-links) | Outside web service | A ready-made Stripe checkout page for one product or price, shared as a link. |
| [Google Fonts](https://fonts.google.com) | Loaded from a CDN | Bricolage Grotesque, Chakra Petch, JetBrains Mono, Source Serif 4 |

**Built into the browser:** Canvas 2D, WebGL, localStorage, File downloads (Blob).

**Anvil platform:** Anvil, Anvil Data Tables, Anvil Email, Anvil JS bridge (anvil.js), Anvil Secrets, Anvil Users, Anvil Google service, Anvil HTTP, Anvil timezones (anvil.tz).

**Build and test tools (not shipped):** axe-core, Node.js, Headless Chrome (DevTools Protocol), PyYAML.

<!-- libraries:end -->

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
client_code/    catalog.py (the eighteen courses), startup.py, router.py, state.py, auth.py, legal.py; Layouts/Shell, Pages/*, Components/*, Items/*, Dialogs/*
server_code/    common.py, Redirects.py (routes + visit counts), Accounts.py, Admin.py, DemoData.py, Feedback.py, SchemaCheck.py, legal_server.py
theme/assets/   app.css, icons.css (generated), app-kit.js, theme.css (spinner), icon.svg + PNG icons
tools/          check.py, assets.py, build_icons.py, make_icons.py, ui_test.py + ui/, live/drive.mjs, testing/
```
