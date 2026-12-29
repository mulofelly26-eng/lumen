# Lumen

A movie, TV show and anime website built from scratch as a learning project: browse and search a catalogue, watch trailers, save titles to **My List**, pick up where you left off, and switch between profiles with age limits. It is plain HTML, CSS and JavaScript in the browser, a small Express API behind it, and a MySQL database. The catalogue (posters, ratings, trailers, seasons) comes from [TMDB](https://www.themoviedb.org/).

<img width="1270" height="652" alt="Screenshot 2026-12-28 175754" src="https://github.com/user-attachments/assets/10003d08-9280-4a81-aab4-35925565e0fb" />
<img width="1271" height="652" alt="Screenshot 2026-12-28 175825" src="https://github.com/user-attachments/assets/bb62b385-4334-477e-929e-e0c4dd762842" />
<img width="1266" height="654" alt="Screenshot 2026-12-28 175854" src="https://github.com/user-attachments/assets/78f2b23f-49a3-401a-a7f4-bf57fd4b51ee" />


> This product uses the TMDB API but is not endorsed or certified by TMDB.

---

## Contents

1. [Features](#features)
2. [How it is built](#how-it-is-built)
3. [Project structure](#project-structure)
4. [How the main parts work](#how-the-main-parts-work)
5. [API reference](#api-reference)
6. [Database](#database)
7. [Run it on your own computer](#run-it-on-your-own-computer)
8. [Environment variables](#environment-variables)
9. [Deploy it](#deploy-it)
10. [Build your own, step by step](#build-your-own-step-by-step)
11. [Good to know](#good-to-know)
12. [Content and legal note](#content-and-legal-note)

---

## Features

- **Three catalogues:** movies, TV shows and anime, each with its own browse page.
- **Search** by title, genre, year and type, with a debounced live search box.
- **Home page** with a hero banner that plays a trailer, "Browse by category", and a **Continue watching** row for logged-in users.
- **Watch page** with an embedded player. TV shows and anime get **Season** and **Episode** dropdowns, filled with the real number of episodes in each season.
- **Accounts:** register, log in, log out. Passwords are hashed, and the login lives in an HTTP-only cookie.
- **My List:** save and remove titles.
- **Profiles:** up to 5 per account, each with a name, colour and age. A profile only sees titles it is old enough for.
- **Responsive design:** a floating pill menu on desktop, a bottom tab bar on phones.
- **Security basics:** Content-Security-Policy and other headers, rate limiting on login and sign-up, input checks on every route.

## How it is built

| Layer | What it uses |
|---|---|
| Front end | Plain HTML, CSS and JavaScript. No framework and no build step |
| API | Node.js and Express 5 (`server/server.js`) |
| Database | MySQL, accessed with `mysql2` |
| Auth | `bcryptjs` for password hashes, `jsonwebtoken` for the session, `cookie-parser` |
| Safety | `helmet` (security headers) and `express-rate-limit` |
| Catalogue data | TMDB API, imported by scripts you run by hand |
| Hosting | Cloudflare Workers (site and `/api` proxy), Render (API), Aiven (MySQL) |

```mermaid
flowchart LR
    B["Browser"] -->|"pages, CSS, JS"| W["Cloudflare Worker<br/>serves /public"]
    B -->|"/api/..."| W
    W -->|"proxy + retry"| R["Render<br/>Express API"]
    R --> D[("Aiven MySQL")]
    R -->|"season counts"| T["TMDB API"]
    B -.->|"iframe"| P["Embed player"]
    B -.->|"iframe"| Y["YouTube trailers"]
    S["Import scripts<br/>run by hand"] --> D
    S --> T
```

**Why the Worker sits in front of the API.** The browser only ever talks to one address (the Cloudflare one). Requests that start with `/api/` are forwarded to the Express server, so the login cookie stays on a single site and the browser never has to make cross-site requests. Everything else is served straight from the `public/` folder.

## Project structure

```
lumen/
├── public/                  The whole front end (served as static files)
│   ├── index.html           Home: hero, categories, rows, continue watching
│   ├── browse.html          Movies / TV Shows / Anime (?type=movie|tv|anime)
│   ├── search.html          Search with genre, year and type filters
│   ├── movie.html           Title details page
│   ├── watch.html           Player page (+ season and episode dropdowns)
│   ├── mylist.html          The saved titles of the logged-in profile
│   ├── profiles.html        Choose, add, edit and delete profiles
│   ├── login.html           Log in and register tabs
│   ├── about.html, faq.html, contact.html
│   ├── *.css                style.css is shared; each page adds its own file
│   ├── _headers             Security headers for the Cloudflare-served pages
│   ├── images/              Logo and app icons
│   └── js/
│       ├── main.js          Home page rows
│       ├── hero.js          Hero banner with trailer
│       ├── categories.js    "Browse by category" posters
│       ├── continue.js      "Continue watching" row
│       ├── browse.js, search.js, movie.js, mylist.js
│       ├── watch.js         Watch page: embed URL, season/episode dropdowns
│       ├── auth.js, profiles.js, nav.js
│       ├── footer.js        Footer, navbar behaviour, phone tab bar, floating pill
│       └── player.js        An older experiment, not loaded by any page
├── server/                  The Express API and the data scripts
│   ├── server.js            App setup, security headers, movie and history routes
│   ├── auth.js              Register, login, logout, /me, session cookie
│   ├── profiles.js          Profile routes (password-protected changes)
│   ├── watchlist.js         My List routes
│   ├── age.js               Age filter applied to every /api response
│   ├── security.js          Finds the real visitor address behind the proxy
│   ├── db.js                MySQL connection pool (with SSL for hosted databases)
│   ├── schema.sql           Tables for a local database (+ sample data)
│   ├── schema-hosted.sql    Tables and migrations for a hosted database
│   └── import-*.js, fill-*.js, add-title.js    Data scripts, see below
├── worker/index.js          Cloudflare Worker: serves /public, proxies /api, keep-alive ping
├── functions/api/[[path]].js  The same proxy as a Cloudflare Pages Function (alternative)
├── wrangler.jsonc           Worker settings (name, assets, API address, cron)
└── package.json             Dependencies and npm scripts
```

## How the main parts work

### Pages and scripts
Every page is a normal HTML file that loads a few small scripts with `defer`. Scripts fetch JSON from `/api/...` and build the page with the DOM. Text from the API is always inserted with `textContent`, never as HTML. `footer.js` is loaded on every page and also draws the footer, handles the navbar going solid on scroll, adds the phone tab bar and the floating pill menu.

### Accounts and sessions
`POST /api/auth/register` and `/login` check the input, hash passwords with bcrypt (cost 12) and set a signed JWT in an **HTTP-only, SameSite=Lax** cookie (marked `Secure` in production) that lasts 7 days. Failed logins are limited to 10 per 15 minutes per visitor, and sign-ups to 10 per hour. `requireAuth` protects private routes, `optionalAuth` fills in the user when there is one.

### Profiles and age limits
An account has a main profile and up to 4 more. Each profile has an age. Every title has a `min_age`, taken from its TMDB certification (for example PG-13 becomes 13, TV-MA becomes 18); titles with no rating count as 16+. `server/age.js` wraps `res.json` for every `/api` route, so lists drop titles that are too old for the profile and a single too-old title returns 403. Visitors who are not logged in are treated as 18. Creating, editing or deleting a profile needs the account password, and so does switching to a profile with a higher age than the one in use, so nobody can raise their own age limit.

### The watch page
`watch.js` reads `?id=` (and `season` and `episode` for shows), fetches the title, and builds the player address from its TMDB id using the `PLAYER_URLS` table at the top of the file. TV shows and anime get Season and Episode dropdowns. The real episode count of every season comes from `GET /api/movies/:id/seasons`, which asks TMDB and keeps the answer for 24 hours; if TMDB cannot be reached, the page falls back to the `seasons` and `episodes` columns. After a visitor has stayed 30 seconds, the page sends `POST /api/movies/:id/watched` so the title shows up in Continue watching.

### Hosting trick: the Worker
`worker/index.js` forwards `/api/*` to Render, adds the visitor's real address with a shared secret, and **retries read requests** (for about 26 seconds) while a sleeping free Render server wakes up. A cron trigger pings `/healthz` every 10 minutes to keep it awake.

### Data scripts
Run from the project folder. They read `.env` (or the file named in `ENV_FILE`) and need `TMDB_TOKEN`.

| Command | What it does |
|---|---|
| `npm run import [pages]` | Imports popular movies (20 per page, up to 5 pages) with runtime and trailer |
| `node server/import-tv.js [pages]` | Imports popular TV shows with seasons and episodes |
| `node server/import-anime.js [pages]` | Imports popular Japanese animation as `anime` |
| `node server/fill-ratings.js` | Fetches the age rating of each title and sets `min_age` |
| `npm run fill:trailers` | Finds YouTube trailers for titles without one |
| `npm run fill:ids` | Finds the TMDB id of older titles that lack one |
| `npm run manual` | Asks questions in the terminal and adds one title by hand |

The scripts do not duplicate titles that already exist, so you can run them again.

## API reference

**Public** (age-filtered for the current profile)

| Method and path | Purpose |
|---|---|
| `GET /api/movies?type=movie\|tv\|anime` | List titles of one type (default `movie`) |
| `GET /api/movies/featured` | Up to 6 random titles with a trailer, for the hero |
| `GET /api/movies/search?q=&genre=&year=&type=` | Search (at least one filter is needed) |
| `GET /api/movies/:id` | One title with its details |
| `GET /api/movies/:id/seasons` | Episode count of each season (from TMDB) |
| `GET /api/filters` | Genres and years for the search drop-downs |
| `GET /healthz` | Health check for the host |

**Needs login**

| Method and path | Purpose |
|---|---|
| `POST /api/auth/register`, `/login`, `/logout` | Account and session |
| `GET /api/auth/me` | The current user |
| `GET /api/watchlist` | My List |
| `POST` / `DELETE /api/watchlist/:movieId` | Add or remove a title |
| `GET /api/history` | Continue watching |
| `POST /api/movies/:id/watched` | Mark a title as opened |
| `GET` / `PUT /api/movies/:id/progress` | Read or save a position in seconds (for a self-hosted video) |
| `GET /api/profiles`, `POST /api/profiles` | List and create profiles (creating needs the account password) |
| `PUT` / `DELETE /api/profiles/:id` | Edit or delete (account password required) |
| `POST /api/profiles/select` | Switch profile (password required when the new profile has a higher age) |

## Database

MySQL with these tables:

| Table | Holds |
|---|---|
| `users` | Accounts and profiles. A profile is a `users` row whose `parent_id` points to the main account |
| `movies` | Every title: `type` (`movie`, `tv`, `anime`), `tmdb_id`, `seasons`, `episodes`, poster, trailer, `rating`, `age_rating`, `min_age`, optional `video_url` |
| `genres`, `movie_genres` | Genres and the many-to-many link to titles |
| `watchlist` | My List: `(user_id, movie_id)` |
| `watch_history` | Continue watching: progress, duration and `updated_at` |

Foreign keys use `ON DELETE CASCADE`, and `(type, tmdb_id)` is unique so the same TMDB id can exist as both a movie and a show.

## Run it on your own computer

You need **Node.js 18 or newer**, a **MySQL 8** server, and a free **TMDB** account for the API token.

```bash
git clone https://github.com/mulofelly26-eng/lumen.git
cd lumen
npm install
```

**1. Create the database** (any MySQL client):

```sql
CREATE DATABASE lumen CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lumen;
```

Then create the tables. The SQL files are written as a history of changes, so run the parts in this order instead of the whole file at once:

1. The `CREATE TABLE` statements in `server/schema-hosted.sql` (`users`, `genres`, `movies`, `movie_genres`, `watchlist`, `watch_history`).
2. The columns for TV shows and anime:
   ```sql
   ALTER TABLE movies
       ADD COLUMN type ENUM('movie','tv','anime') NOT NULL DEFAULT 'movie',
       ADD COLUMN seasons SMALLINT UNSIGNED NULL,
       ADD COLUMN episodes SMALLINT UNSIGNED NULL;
   ALTER TABLE movies DROP INDEX uq_movies_tmdb_id,
       ADD UNIQUE KEY uq_movies_type_tmdb (type, tmdb_id);
   ```
3. Profiles and ages (the `ALTER TABLE users ...` and `ALTER TABLE movies ADD COLUMN age_rating ...` statements at the end of `schema-hosted.sql`).

`schema.sql` also creates sample titles; the hosted file does not, so prefer the hosted one and fill the catalogue from TMDB.

**2. Create a `.env` file** in the project folder (it is ignored by git). See [Environment variables](#environment-variables):

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=lumen
JWT_SECRET=paste_a_long_random_string_here
TMDB_TOKEN=your_tmdb_read_access_token
```

Make a JWT secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

**3. Fill the catalogue and start:**

```bash
npm run import 2                 # 40 movies
node server/import-tv.js 2       # 40 TV shows
node server/import-anime.js 2    # 40 anime
node server/fill-ratings.js      # age ratings for the profile age limits
npm start                        # http://localhost:3000
```

Express serves the `public/` folder too, so opening `http://localhost:3000` is the whole site, with no Worker needed.

## Environment variables

| Variable | Where | Meaning |
|---|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | server | MySQL connection |
| `DB_CA` | server | The provider's CA certificate text (hosted databases). Encrypts and verifies the server |
| `DB_SSL` | server | `true` = encrypted but identity not checked (use `DB_CA` instead when you can) |
| `JWT_SECRET` | server | Signs the login cookie. **At least 32 characters**, or the server refuses to start |
| `TMDB_TOKEN` | server and scripts | TMDB "API Read Access Token". Used by the import scripts and by the seasons route |
| `PROXY_SECRET` | server and Worker | The same secret (16+ characters) in both places, so the server trusts the visitor address the Worker sends |
| `NODE_ENV` | server | Set to `production` when deployed so the cookie is marked `Secure` |
| `PORT` | server | Set by the host. Defaults to 3000 |
| `ENV_FILE` | scripts | Use a different env file, for example one that points at the hosted database |
| `API_ORIGIN` | Worker (`wrangler.jsonc`) | Address of the Express server, with no slash at the end |

Never commit a `.env` file or a database backup. Both contain secrets or user data.

## Deploy it

The setup this project uses is free or cheap, and each part can be swapped.

1. **Database (Aiven, or any hosted MySQL).** Create a MySQL service, download its CA certificate, and run the SQL from the section above. Put the connection details in a separate env file (for example `.env.aiven`) and run the import scripts against it with `ENV_FILE`.
2. **API (Render).** Create a Web Service from this repository. Build command `npm install`, start command `npm start`, health check path `/healthz`. Add the variables above (`DB_*`, `DB_CA`, `JWT_SECRET`, `TMDB_TOKEN`, `PROXY_SECRET`, `NODE_ENV=production`).
3. **Site and proxy (Cloudflare Workers).** Set `API_ORIGIN` in `wrangler.jsonc` to your Render address. Add `PROXY_SECRET` as a Worker secret (the same value as on Render), then run `npx wrangler deploy`. The Worker serves `public/` and proxies `/api/*`. If you prefer Cloudflare Pages, `functions/api/[[path]].js` does the proxying for you; set `API_ORIGIN` in the Pages settings.
4. **Security headers.** Static pages get their headers from `public/_headers`, and API responses from `helmet` in `server/server.js`. When you change the player host, update **both** places (the `frame-src` list), or the browser will block the iframe.

## Build your own, step by step

This is the order the project grew in, and a good order to follow if you want to build something similar.

1. **Plan the data.** Sketch the tables (titles, genres, users, a saved list, watch history) and write the SQL. Link titles to genres with a many-to-many table.
2. **Read-only API.** Start with `GET /api/movies` and `GET /api/movies/:id` in Express, using parameterised queries (`?` placeholders) so input can never become SQL.
3. **Front end.** Build the home page with plain HTML and CSS, then a script that fetches `/api/movies` and draws a poster card for each title. Add the browse, details and search pages the same way.
4. **Load real data.** Register for a free TMDB token and write an import script (`server/import-tmdb.js` is a small, readable example): fetch popular titles, convert each one to a database row, and skip ones you already have.
5. **Accounts.** Add register and login with bcrypt hashes and a JWT in an HTTP-only cookie, plus rate limits on both routes. Protect private routes with a `requireAuth` middleware.
6. **Personal features.** Build My List (`watchlist`) and Continue watching (`watch_history`) on top of the logged-in user.
7. **TV shows and anime.** Add a `type` column plus `seasons` and `episodes`, write the TV and anime importers, and give the watch page season and episode controls.
8. **Profiles and age limits.** Add `parent_id` and `age` to users, a `min_age` to titles, and filter every response in one place.
9. **Harden it.** Add `helmet`, a Content-Security-Policy, size limits on request bodies, and error handling that never leaks details.
10. **Deploy.** Put the database, the API and the static site on separate hosts, and connect them with a small proxy (the Worker) so the browser sees one address.

## Good to know

- **Free hosting sleeps.** A free Render service stops after about 15 minutes with no visitors. The Worker retries and pings it to hide this, but the very first request can still be slow.
- **Free MySQL on Aiven was retired in late 2026.** A hosted database now costs a few dollars a month, or you can move to another provider. Take a `mysqldump` backup before any move.
- **Season counts need `TMDB_TOKEN` on the server.** Without it, `/api/movies/:id/seasons` returns an empty list and the episode dropdown falls back to one episode count for every season.
- **An embedded player belongs to someone else.** The page can choose which player to load, but cannot change how that player behaves (ads, size, sandbox rules) or read its playback position. That is why "Continue watching" records that a title was opened, not the exact second.
- **Not tracked:** which episode of a show you reached.

## Content and legal note

Lumen stores **information about** titles (names, posters, ratings, trailers), not the films themselves. TMDB data must be credited, as in the footer. Before you point the watch page at any video source, make sure you have the right to stream that content. The safest options are your own files, public-domain or Creative Commons films, or a service whose terms allow embedding. A self-hosted file can be played by setting a title's `video_url`, and `GET`/`PUT /api/movies/:id/progress` can store its exact position.

## Credits

Built by Mulo as a learning project. Catalogue data and images from [TMDB](https://www.themoviedb.org/). Fonts from Google Fonts.
