// Saves a landscape backdrop image for every title (used by the category tiles on the home page).
//   node server/fill-backdrops.js
// Run the ALTER TABLE first. Run it again after every import. For the hosted database: $env:ENV_FILE=".env.aiven"

const path = require("path");
require("dotenv").config({ path: process.env.ENV_FILE || path.join(__dirname, "..", ".env") });
const pool = require("./db");

const TOKEN = process.env.TMDB_TOKEN;
if (!TOKEN) { console.error("Missing TMDB_TOKEN in your .env file."); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
    const [rows] = await pool.query(
        "SELECT id, type, tmdb_id, title FROM movies WHERE tmdb_id IS NOT NULL AND backdrop_url IS NULL ORDER BY id"
    );
    console.log(`${rows.length} title(s) without a backdrop.\n`);

    let saved = 0, none = 0;
    for (const row of rows) {
        const res = await fetch(`https://api.themoviedb.org/3/${row.type === "movie" ? "movie" : "tv"}/${row.tmdb_id}`, {
            headers: { accept: "application/json", Authorization: "Bearer " + TOKEN },
        });
        if (res.status === 401) throw new Error("TMDB rejected the key (401).");
        if (res.status === 429) throw new Error("TMDB rate limit (429). Wait a minute and run again.");

        const d = res.ok ? await res.json() : null;
        const url = d && d.backdrop_path ? "https://image.tmdb.org/t/p/w780" + d.backdrop_path : "";   // '' = checked, none exists

        await pool.execute("UPDATE movies SET backdrop_url = ? WHERE id = ?", [url, row.id]);
        if (url) { saved++; console.log("  saved: " + row.title); } else { none++; console.log("  none:  " + row.title); }
        await sleep(150);
    }
    console.log(`\nDone. Backdrops saved: ${saved}. Without one: ${none}.`);
}

main().catch((e) => { console.error("\nFailed:", e.message); process.exitCode = 1; }).finally(() => pool.end());
