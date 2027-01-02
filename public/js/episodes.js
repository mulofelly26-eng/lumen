// Episode list for tv shows and animes (the panel next to / under the player).
// It does NOT change watch.js. It only reads the season and episode dropdowns,
// and when you tap an episode it changes those dropdowns for you.

(function () {
    const panel      = document.getElementById("episode-panel");
    const list       = document.getElementById("ep-list");
    const countEl    = document.getElementById("ep-count");
    const seasonEl   = document.getElementById("ep-season-label");
    const searchEl   = document.getElementById("ep-search");
    const bar        = document.getElementById("episode-bar");
    const seasonSel  = document.getElementById("season-input");
    const episodeSel = document.getElementById("episode-input");
    const titleEl    = document.getElementById("watch-title");
    const page       = document.querySelector(".watch-page");
    if (!panel || !list || !bar || !seasonSel || !episodeSel || !titleEl) return;

    const movieId = new URLSearchParams(location.search).get("id");
    if (!movieId || !/^\d+$/.test(movieId)) return;

    const IMG = "https://image.tmdb.org/t/p/w300";
    const cache = new Map();          // season number -> array of episodes
    let shownSeason = 0;              // season currently drawn in the list
    let episodes = [];
    let current = 0;                  // episode being watched
    let requestId = 0;                // ignores answers that arrive too late

    // ---------- helpers ----------
    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function formatDate(iso) {
        if (!iso) return "";
        const d = new Date(iso + "T00:00:00");
        return isNaN(d) ? "" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    }

    // When the server has no details, we still show numbered rows taken from the dropdown
    function fallbackEpisodes() {
        return [...episodeSel.options].map((o) => ({
            episode: Number(o.value), name: "", overview: "", air_date: null, runtime: null, still: null,
        }));
    }

    async function fetchSeason(s) {
        if (cache.has(s)) return cache.get(s);
        try {
            const response = await fetch(
                "/api/movies/" + encodeURIComponent(movieId) + "/seasons/" + s + "/episodes"
            );
            if (!response.ok) throw new Error("status " + response.status);
            const data = await response.json();
            const items = (data.episodes || []).filter((e) => Number.isInteger(e.episode) && e.episode >= 1);
            if (items.length) { cache.set(s, items); return items; }
        } catch (err) {
            console.warn("Could not load episode details:", err);
        }
        return null;                      // not cached, so a later visit can try again
    }

    // ---------- drawing ----------
    function buildRow(e) {
        const li = el("li", "ep-item");
        li.dataset.episode = String(e.episode);

        const button = el("button", "ep-row");
        button.type = "button";
        button.dataset.episode = String(e.episode);

        const thumb = el("span", "ep-thumb");
        if (e.still && /^\/[\w.-]+$/.test(e.still)) {
            const img = el("img");
            img.src = IMG + e.still;
            img.alt = "";
            img.loading = "lazy";
            img.decoding = "async";
            thumb.appendChild(img);
        } else {
            thumb.classList.add("no-img");
        }
        thumb.appendChild(el("span", "ep-num", String(e.episode)));
        const play = el("span", "ep-play");
        play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
        thumb.appendChild(play);

        const info = el("span", "ep-info");
        const title = el("span", "ep-title");
        title.appendChild(el("b", null, e.episode + "."));
        title.appendChild(document.createTextNode(" " + (e.name || "Episode " + e.episode)));
        info.appendChild(title);

        const meta = [];
        if (e.runtime) meta.push(e.runtime + " min");
        const date = formatDate(e.air_date);
        if (date) meta.push(date);
        if (meta.length) info.appendChild(el("span", "ep-meta", meta.join("  \u00b7  ")));
        if (e.overview) info.appendChild(el("span", "ep-overview", e.overview));
        info.appendChild(el("span", "ep-now", "Now playing"));

        button.append(thumb, info);
        li.appendChild(button);
        li._search = (e.episode + " " + (e.name || "") + " " + (e.overview || "")).toLowerCase();
        return li;
    }

    function render() {
        list.textContent = "";
        const frag = document.createDocumentFragment();
        for (const e of episodes) frag.appendChild(buildRow(e));
        list.appendChild(frag);
        countEl.textContent = String(episodes.length);
        seasonEl.textContent = "Season " + shownSeason;
        applyFilter();
        markCurrent(true);
    }

    function applyFilter() {
        const q = searchEl.value.trim().toLowerCase();
        let shown = 0;
        for (const li of list.children) {
            const match = !q || li._search.includes(q);
            li.hidden = !match;
            if (match) shown++;
        }
        let empty = list.querySelector(".ep-empty");
        if (!shown) {
            if (!empty) { empty = el("li", "ep-empty", "No episode matches your search."); list.appendChild(empty); }
        } else if (empty) {
            empty.remove();
        }
    }

    function markCurrent(scroll) {
        for (const li of list.querySelectorAll(".ep-item")) {
            const on = Number(li.dataset.episode) === current;
            li.classList.toggle("is-current", on);
            const b = li.firstElementChild;
            if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
            if (on && scroll) {
                // scroll only the list, never the whole page
                list.scrollTop = Math.max(0, li.offsetTop - list.offsetTop - 8);
            }
        }
    }

    // ---------- follow the player ----------
    async function sync() {
        if (bar.hidden) return;                       // movies have no episode list
        const s = Number(seasonSel.value);
        const e = Number(episodeSel.value);
        if (!Number.isInteger(s) || s < 1) return;

        panel.hidden = false;
        page.classList.add("has-episodes");
        current = e;

        if (s === shownSeason) { markCurrent(true); return; }

        const mine = ++requestId;
        shownSeason = s;
        seasonEl.textContent = "Season " + s;
        countEl.textContent = "";
        list.textContent = "";
        list.appendChild(el("li", "ep-empty", "Loading episodes..."));

        const items = await fetchSeason(s);
        if (mine !== requestId) return;               // the person already moved to another season
        episodes = items || fallbackEpisodes();
        render();
    }

    // Tap an episode: move the dropdowns, and watch.js does the rest
    list.addEventListener("click", (event) => {
        const row = event.target.closest(".ep-row");
        if (!row) return;
        const n = Number(row.dataset.episode);
        if (n === current) return;
        if (![...episodeSel.options].some((o) => Number(o.value) === n)) {
            const option = document.createElement("option");
            option.value = String(n);
            option.textContent = String(n);
            episodeSel.appendChild(option);
        }
        episodeSel.value = String(n);
        episodeSel.dispatchEvent(new Event("change", { bubbles: true }));
        // on phones the player is above the list: bring it back into view
        if (window.matchMedia("(max-width: 1023px)").matches) {
            document.getElementById("player").scrollIntoView({ behavior: "smooth", block: "center" });
        }
    });

    searchEl.addEventListener("input", applyFilter);

    // watch.js rewrites the title ("Name - S2 E3") every time an episode loads: that is our signal
    new MutationObserver(sync).observe(titleEl, { childList: true, characterData: true, subtree: true });
    new MutationObserver(sync).observe(bar, { attributes: true, attributeFilter: ["hidden"] });
    sync();
})();