// Fetches the age rating of every title from TMDB (the US rating, e.g. PG-13 or TV-MA) and saves it.
//   node server/fill-ratings.js
// Run it after every import. Titles already done are skipped; titles TMDB has no rating for are marked
// as unrated and not asked again. For the hosted database:  $env:ENV_FILE=".env.aiven"

const path = require("path");
require("dotenv").config({ path: process.env.ENV_FILE || path.join(__dirname, "..", ".env") });
const pool = require("./db");

const TOKEN = process.env.TMDB_TOKEN;
if (!TOKEN) { console.error("Missing TMDB_TOKEN in your .env file."); process.exit(1); }

// Rating label -> youngest age it is meant for
const MIN_AGE = {
    "G": 0, "TV-Y": 0, "TV-G": 0, "TV-Y7": 7, "PG": 10, "TV-PG": 10,
    "PG-13": 13, "TV-14": 14, "R": 17, "NC-17": 18, "TV-MA": 18,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tmdb(endpoint, params = {}) {
    const url = new URL("https://api.themoviedb.org/3" + endpoint);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url, { headers: { accept: "application/json", Authorization: "Bearer " + TOKEN } });
    if (res.status === 404) return null;
    if (res.status === 401) throw new Error("TMDB rejected the key (401).");
    if (res.status === 429) throw new Error("TMDB rate limit (429). Wait a minute and run again.");
    if (!res.ok) throw new Error("TMDB answered with status " + res.status);
    return res.json();
}

function movieRating(d) {
    const us = ((d.release_dates && d.release_dates.results) || []).find((r) => r.iso_3166_1 === "US");
    const releases = (us && us.release_dates) || [];
    const theatrical = releases.find((r) => r.type === 3 && r.certification);
    const any = releases.find((r) => r.certification);
    return (theatrical || any || {}).certification || null;
}

function tvRating(d) {
    const us = ((d.content_ratings && d.content_ratings.results) || []).find((r) => r.iso_3166_1 === "US");
    return (us && us.rating) || null;
}

async function main() {
    const [rows] = await pool.query(
        "SELECT id, type, tmdb_id, title FROM movies WHERE tmdb_id IS NOT NULL AND age_rating IS NULL ORDER BY id"
    );
    console.log(`${rows.length} title(s) without an age rating.\n`);

    let rated = 0, unrated = 0;
    for (const row of rows) {
        const isMovie = row.type === "movie";
        const d = await tmdb(
            (isMovie ? "/movie/" : "/tv/") + row.tmdb_id,
            { append_to_response: isMovie ? "release_dates" : "content_ratings" }
        );

        const label = d ? (isMovie ? movieRating(d) : tvRating(d)) : null;
        const minAge = label && label in MIN_AGE ? MIN_AGE[label] : null;

        // '' means "checked, TMDB has no rating", so it is not asked again
        await pool.execute("UPDATE movies SET age_rating = ?, min_age = ? WHERE id = ?", [label && minAge !== null ? label : "", minAge, row.id]);

        if (minAge !== null) { rated++; console.log(`  ${label.padEnd(6)} ${row.title}`); }
        else { unrated++; console.log(`  none   ${row.title}`); }
        await sleep(150);
    }
    console.log(`\nDone. Rated: ${rated}. Without a rating: ${unrated}.`);
}

main().catch((e) => { console.error("\nFailed:", e.message); process.exitCode = 1; }).finally(() => pool.end());
