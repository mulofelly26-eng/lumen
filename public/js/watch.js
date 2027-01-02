// ---------- Settings ----------
// Player address for each kind of title. The TMDB id goes at the end.
// Only "movie" is defined for now. If you add TV shows later, add their pattern here.
// {id} = TMDB id, {season} and {episode} = numbers.
// The "tv" pattern is a GUESS: replace it with the exact format the provider gave you.
// Animes are TV shows on TMDB, so they use the same pattern as "tv".
const PLAYER_URLS = {
    movie: "https://bingeapi.st/embed/movie/{id}?welcome=1&theme=dark",
    tv:    "https://bingeapi.st/embed/tv/{id}/{season}/{episode}?welcome=1&theme=dark"
};
PLAYER_URLS.anime = PLAYER_URLS.tv;

// ---------- Elements ----------
const statusEl    = document.getElementById("status");
const titleEl     = document.getElementById("watch-title");
const detailsLink = document.getElementById("details-link");
const player      = document.getElementById("player");
const frame       = document.getElementById("video-frame");
const episodeBar     = document.getElementById("episode-bar");
const seasonInput    = document.getElementById("season-input");
const episodeInput   = document.getElementById("episode-input");
const prevEpisodeBtn = document.getElementById("prev-episode");
const nextEpisodeBtn = document.getElementById("next-episode");

const params  = new URLSearchParams(window.location.search);
const movieId = params.get("id");          // the id in YOUR database (watch.html?id=5)

// ---------- Helpers ----------
function showStatus(text) {
    statusEl.textContent = text;
    statusEl.hidden = false;
}

// Builds the player address from the TMDB id. Returns null if the id is not a plain number.
function buildPlayerUrl(tmdbId, type = "movie", season = 1, episode = 1) {
    const pattern = PLAYER_URLS[type];
    if (!pattern) return null;
    const parts = { id: tmdbId, season, episode };
    for (const value of Object.values(parts)) {
        if (!/^\d+$/.test(String(value ?? "").trim())) return null;   // digits only
    }
    return pattern.replace(/\{(id|season|episode)\}/g, (_, key) => String(parts[key]).trim());
}

// Reads ?season=2&episode=5 from the address (defaults to 1 and 1)
function positiveInt(value) {
    const n = Number(value);
    return Number.isInteger(n) && n >= 1 && n <= 9999 ? n : 1;
}

// ---------- Season / episode picker (only for tv and anime) ----------
let currentMovie = null;
let season  = positiveInt(params.get("season"));
let episode = positiveInt(params.get("episode"));

// Exact number of episodes in each season, e.g. Map { 1 => 10, 2 => 8 }.
// Comes from /api/movies/:id/seasons. Stays null if the server could not provide it,
// and then the dropdowns fall back to the single "episodes" number from the database.
let seasonEpisodes = null;

const FALLBACK_SEASONS  = 20;      // only used when nothing is known about a title
const FALLBACK_EPISODES = 100;

async function loadSeasonData() {
    try {
        const response = await fetch("/api/movies/" + encodeURIComponent(movieId) + "/seasons");
        if (!response.ok) return;
        const data = await response.json();
        const map = new Map();
        for (const item of data.seasons || []) {
            const s = Number(item.season), e = Number(item.episodes);
            if (Number.isInteger(s) && s >= 1 && Number.isInteger(e) && e >= 1) map.set(s, e);
        }
        if (map.size) seasonEpisodes = map;
    } catch (err) {
        console.warn("Could not load the season list:", err);
    }
}

// Every season number that can be chosen, in order
function seasonList() {
    if (seasonEpisodes) return [...seasonEpisodes.keys()].sort((a, b) => a - b);
    const count = Number(currentMovie.seasons) || FALLBACK_SEASONS;
    return Array.from({ length: count }, (_, i) => i + 1);
}

// How many episodes the given season has (9999 = unknown, no limit)
function episodesIn(s) {
    if (seasonEpisodes && seasonEpisodes.has(s)) return seasonEpisodes.get(s);
    return Number(currentMovie.episodes) || 9999;
}

function maxEpisode() { return episodesIn(season); }

// Brings a season number back to a real one (closest valid season)
function clampSeason(s) {
    const list = seasonList();
    if (list.includes(s)) return s;
    if (!seasonEpisodes) return Math.min(s, Number(currentMovie.seasons) || s);
    let best = list[0];
    for (const n of list) if (n <= s) best = n;
    return best;
}

function fillSelect(select, numbers, selected) {
    const values = numbers.includes(selected) ? numbers : [...numbers, selected].sort((a, b) => a - b);
    select.textContent = "";
    for (const n of values) {
        const option = document.createElement("option");
        option.value = String(n);
        option.textContent = String(n);
        select.appendChild(option);
    }
    select.value = String(selected);
}

// The episode list always shows the episodes of the CURRENT season only
function fillEpisodes() {
    const limit = episodesIn(season);
    const count = limit === 9999 ? FALLBACK_EPISODES : limit;
    fillSelect(episodeInput, Array.from({ length: count }, (_, i) => i + 1), episode);
}

function loadEpisode() {
    const type = currentMovie.type || "movie";
    if (type !== "movie") {
        season  = clampSeason(season);                 // a link like ?season=99 is brought back in range
        episode = Math.min(episode, maxEpisode());
    }
    const url = buildPlayerUrl(currentMovie.tmdb_id, type, season, episode);
    if (!url) {
        player.hidden = true;
        showStatus("This title has no player link yet.");
        return;
    }

    statusEl.hidden = true;
    frame.src = url;
    player.hidden = false;

    if (type !== "movie") {
        fillSelect(seasonInput, seasonList(), season);
        fillEpisodes();
        titleEl.textContent = currentMovie.title + " - S" + season + " E" + episode;

        // keep the address in sync so a refresh or a shared link opens the same episode
        const next = new URL(window.location.href);
        next.searchParams.set("season", season);
        next.searchParams.set("episode", episode);
        history.replaceState(null, "", next);
    }
}

function setupEpisodePicker() {
    episodeBar.hidden = false;

    seasonInput.addEventListener("change", () => {
        season = positiveInt(seasonInput.value);
        episode = 1;                         // a new season starts at episode 1
        loadEpisode();
    });
    episodeInput.addEventListener("change", () => {
        episode = positiveInt(episodeInput.value);
        loadEpisode();
    });

    // Next / Previous also move across seasons: last episode -> next season's episode 1
    prevEpisodeBtn.addEventListener("click", () => {
        if (episode > 1) {
            episode--;
        } else {
            const earlier = seasonList().filter((n) => n < season);
            if (!earlier.length) return;
            season = earlier[earlier.length - 1];
            episode = episodesIn(season) === 9999 ? 1 : episodesIn(season);
        }
        loadEpisode();
    });
    nextEpisodeBtn.addEventListener("click", () => {
        if (episode < maxEpisode()) {
            episode++;
        } else {
            const later = seasonList().filter((n) => n > season);
            if (!later.length) return;
            season = later[0];
            episode = 1;
        }
        loadEpisode();
    });
}

// ---------- Continue watching ----------
// The external player lives on another site, so the browser does not let us read its play position.
// What we can do is remember that the person opened this movie, so it shows up in "Continue watching".
const MARK_AFTER_MS = 30000;   // only count it if they stay on the page for 30 seconds
let canMark = true;            // becomes false when nobody is logged in

async function markWatching() {
    if (!canMark) return;
    try {
        const response = await fetch("/api/movies/" + encodeURIComponent(movieId) + "/watched", {
            method: "POST",
        });
        if (response.status === 401) canMark = false;       // not logged in: stop trying
    } catch (err) {
        console.warn("Could not save watch history:", err);
    }
}

function startMarking() {
    setTimeout(markWatching, MARK_AFTER_MS);
}

// ---------- Start ----------
async function init() {
    if (!movieId || !/^\d+$/.test(movieId)) {
        titleEl.textContent = "No movie selected";
        showStatus("Go back to the home page and pick a movie.");
        return;
    }

    detailsLink.href = "movie.html?id=" + encodeURIComponent(movieId);

    try {
        const response = await fetch("/api/movies/" + encodeURIComponent(movieId));

        if (response.status === 404) {
            titleEl.textContent = "Movie not found";
            showStatus("Sorry, that movie doesn't exist.");
            return;
        }
        if (!response.ok) throw new Error("Server answered with status " + response.status);

        const movie = await response.json();
        titleEl.textContent = movie.title;
        document.title = "Watching " + movie.title + " - Lumen";

        currentMovie = movie;
        if ((movie.type || "movie") !== "movie") {
            await loadSeasonData();          // exact episode count of every season
            setupEpisodePicker();
        }

        loadEpisode();
        if (!player.hidden) startMarking();
    } catch (error) {
        console.error(error);
        titleEl.textContent = "Something went wrong";
        showStatus("Could not load this movie. Check that the server is running and try again.");
    }
}

init();