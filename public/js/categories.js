// "Browse by category" on the home page: Movies, TV Shows, Anime.
// Each category is one landscape picture with a dark shade and its name on top.
// The picture is the backdrop of a random title of that category; if backdrops are not saved yet
// (see fill-backdrops.js), a poster is used instead.
(function () {
    const firstRow = document.querySelector("main .row");
    if (!firstRow) return;

    const style = document.createElement("style");
    style.textContent = `
        .cats { padding: 24px var(--gutter) 0; }
        .cats h2 { font-family: var(--font-display); font-weight: 700; font-size: clamp(1.3rem, 3vw, 1.75rem); letter-spacing: -0.02em; margin-bottom: 14px; }
        .cat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
        .cat-tile { position: relative; display: block; aspect-ratio: 16 / 9; border-radius: 14px; overflow: hidden; isolation: isolate;
            background: var(--surface); transition: transform 0.45s var(--ease), box-shadow 0.45s var(--ease); }
        .cat-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0;
            transition: opacity 0.8s ease, transform 0.9s var(--ease); }
        .cat-img.loaded { opacity: 0.72; }
        .cat-tile::after { content: ""; position: absolute; inset: 0; transition: opacity 0.45s ease;
            background: linear-gradient(to top, rgba(0,0,0,0.82), rgba(0,0,0,0.3) 55%, rgba(0,0,0,0.4)); }
        .cat-name { position: absolute; z-index: 1; left: 22px; bottom: 18px; font-family: var(--font-display); font-weight: 800;
            font-size: clamp(1.7rem, 3vw, 2.5rem); letter-spacing: -0.03em; line-height: 1; text-shadow: 0 2px 16px rgba(0,0,0,0.65);
            transition: transform 0.45s var(--ease); }
        @media (hover: hover) and (pointer: fine) {
            .cat-tile:hover, .cat-tile:focus-visible { transform: translateY(-5px); box-shadow: 0 24px 44px -18px color-mix(in srgb, var(--glow) 70%, transparent); }
            .cat-tile:hover .cat-img, .cat-tile:focus-visible .cat-img { transform: scale(1.07); opacity: 0.88; }
            .cat-tile:hover .cat-name, .cat-tile:focus-visible .cat-name { transform: translateY(-4px); }
        }
        @media (max-width: 720px) { .cat-grid { grid-template-columns: 1fr; gap: 14px; } }
    `;
    document.head.appendChild(style);

    const pick = (list) => list[Math.floor(Math.random() * list.length)];

    // A landscape backdrop first; a poster only if there are none yet
    async function findPicture(type) {
        try {
            const response = await fetch("/api/covers?type=" + type);
            if (response.ok) {
                const covers = (await response.json()).filter((item) => item.backdrop_url);
                if (covers.length) return { url: pick(covers).backdrop_url, position: "center" };
            }
        } catch { /* the server may not have the covers route yet */ }

        try {
            const response = await fetch("/api/movies?type=" + type);
            if (response.ok) {
                const items = (await response.json()).filter((item) => (item.type || "movie") === type && item.poster_url);
                if (items.length) return { url: pick(items).poster_url, position: "center 22%" };
            }
        } catch { /* leave the tile without a picture */ }
        return null;
    }

    const section = document.createElement("section");
    section.className = "cats";
    section.setAttribute("aria-labelledby", "cats-title");
    const h2 = document.createElement("h2");
    h2.id = "cats-title";
    h2.textContent = "Browse by category";
    const grid = document.createElement("div");
    grid.className = "cat-grid";

    [["movie", "Movies"], ["tv", "TV Shows"], ["anime", "Anime"]].forEach(([type, name]) => {
        const tile = document.createElement("a");
        tile.className = "cat-tile";
        tile.href = "browse.html?type=" + type;

        const label = document.createElement("strong");
        label.className = "cat-name";
        label.textContent = name;
        tile.appendChild(label);
        grid.appendChild(tile);

        findPicture(type).then((picture) => {
            if (!picture) return;
            const img = document.createElement("img");
            img.className = "cat-img";
            img.alt = "";
            img.style.objectPosition = picture.position;
            img.addEventListener("load", () => img.classList.add("loaded"));     // fades in once it has arrived
            img.addEventListener("error", () => img.remove());
            img.src = picture.url;
            tile.prepend(img);
        });
    });

    section.append(h2, grid);
    firstRow.before(section);
})();