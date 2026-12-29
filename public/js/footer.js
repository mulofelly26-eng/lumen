(function () {
    const LINKS = [
        ["About us", "about.html"],
        ["FAQ", "faq.html"],
        ["Contact", "contact.html"],
    ];

    const BROWSE = [
        ["Movies", "browse.html?type=movie"],
        ["TV Shows", "browse.html?type=tv"],
        ["Anime", "browse.html?type=anime"],
    ];

    const style = document.createElement("style");
    style.textContent = `
        .logo { display: inline-flex; align-items: center; gap: 10px; }
        .logo img { display: block; border-radius: 8px; }

        /* ---------- Sticky footer: short pages push it to the bottom of the screen ---------- */
        body {
            display: flex;
            flex-direction: column;
            min-height: 100vh;
            min-height: 100dvh;
        }
        body > main {
            flex: 1 0 auto;
            width: 100%;          /* same width as before; max-width and auto margins still centre it */
        }
        body > .site-footer {
            flex-shrink: 0;       /* main grows to fill short pages, so the footer ends up at the bottom edge */
        }
        /* The glow behind the page was a fixed 1100px tall, which made short pages scroll past the footer */
        body::before { height: min(1100px, 100%); }

        /* ---------- Footer: dark night sky, big faded wordmark ---------- */
        .site-footer {
            --f-accent: var(--accent, #ffc929);
            position: relative;
            isolation: isolate;
            overflow: hidden;
            margin: 80px 0 0;
            padding: 72px 0 0;
            color: rgba(255, 255, 255, 0.72);
            background:
                radial-gradient(760px 340px at 10% 100%, rgba(255, 201, 41, 0.10), transparent 65%),
                radial-gradient(720px 320px at 92% 0%, rgba(120, 140, 255, 0.09), transparent 65%),
                #07080c;
            border-top: 1px solid rgba(255, 255, 255, 0.08);
        }

        /* the stars: two layers of tiny dots, the second one twinkles */
        .site-footer::before,
        .site-footer::after {
            content: "";
            position: absolute;
            inset: 0;
            z-index: -1;
            pointer-events: none;
            background-repeat: no-repeat;
        }
        .site-footer::before {
            background-image:
                radial-gradient(1.5px 1.5px at 3% 7%, #fff 99%, transparent),
                radial-gradient(1px 1px at 14% 58%, rgba(255,255,255,.8) 99%, transparent),
                radial-gradient(1.5px 1.5px at 23% 31%, rgba(255,255,255,.9) 99%, transparent),
                radial-gradient(1px 1px at 31% 74%, rgba(255,255,255,.7) 99%, transparent),
                radial-gradient(1.5px 1.5px at 42% 12%, #fff 99%, transparent),
                radial-gradient(1px 1px at 49% 47%, rgba(255,255,255,.7) 99%, transparent),
                radial-gradient(1.5px 1.5px at 58% 26%, rgba(255,255,255,.9) 99%, transparent),
                radial-gradient(1px 1px at 66% 66%, rgba(255,255,255,.8) 99%, transparent),
                radial-gradient(1.5px 1.5px at 80% 8%, #fff 99%, transparent),
                radial-gradient(1px 1px at 82% 52%, rgba(255,255,255,.7) 99%, transparent),
                radial-gradient(1.5px 1.5px at 90% 34%, rgba(255,255,255,.9) 99%, transparent),
                radial-gradient(1px 1px at 96% 78%, rgba(255,255,255,.7) 99%, transparent);
        }
        .site-footer::after {
            background-image:
                radial-gradient(2px 2px at 11% 40%, #fff 99%, transparent),
                radial-gradient(2px 2px at 30% 9%, var(--f-accent) 99%, transparent),
                radial-gradient(2px 2px at 38% 62%, #fff 99%, transparent),
                radial-gradient(2px 2px at 54% 8%, #fff 99%, transparent),
                radial-gradient(2px 2px at 70% 44%, var(--f-accent) 99%, transparent),
                radial-gradient(2px 2px at 86% 70%, #fff 99%, transparent),
                radial-gradient(2px 2px at 93% 14%, #fff 99%, transparent);
            animation: site-footer-twinkle 4.5s ease-in-out infinite alternate;
        }
        @keyframes site-footer-twinkle {
            from { opacity: 0.25; }
            to   { opacity: 1; }
        }

        .site-footer-inner {
            position: relative;
            z-index: 1;
            max-width: 1180px;
            margin: 0 auto;
            padding: 0 24px;
        }

        .site-footer-grid {
            display: grid;
            grid-template-columns: 1.7fr 1fr 1fr;
            gap: 40px 48px;
        }

        .site-footer-title {
            margin: 0 0 14px;
            font-family: "Fraunces", Georgia, "Times New Roman", serif;
            font-size: 1.3rem;
            font-weight: 800;
            font-style: italic;
            line-height: 1.2;
            letter-spacing: 0;
            color: #fff;
        }

        .site-footer-brand .site-footer-title {
            font-size: 1.7rem;
        }
        .site-footer-brand .site-footer-title span {
            color: var(--f-accent);
        }

        .site-footer-tagline {
            margin: 0;
            max-width: 32ch;
            font-size: 0.95rem;
            line-height: 1.6;
            color: rgba(255, 255, 255, 0.6);
        }

        .site-footer-links {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            gap: 2px;
        }
        .site-footer-links a {
            display: inline-block;
            padding: 6px 0;
            font-weight: 500;
            color: rgba(255, 255, 255, 0.72);
            transition: color 0.2s, transform 0.2s;
        }
        .site-footer-links a:hover,
        .site-footer-links a:focus-visible {
            color: var(--f-accent);
            transform: translateX(4px);
        }
        .site-footer-links a:focus-visible {
            outline: 2px solid var(--f-accent);
            outline-offset: 3px;
            border-radius: 4px;
        }

        .site-footer-small {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            gap: 6px 32px;
            margin-top: 52px;
            padding: 22px 64px 0 0;
            border-top: 1px solid rgba(255, 255, 255, 0.08);
        }
        .site-footer p { margin: 0; font-size: 0.86rem; line-height: 1.6; }
        .site-footer p a { color: var(--f-accent); }
        .site-footer p a:hover { text-decoration: underline; }

        /* the big faded wordmark, cut off at the bottom edge */
        .site-footer-mark {
            position: relative;
            z-index: 0;
            margin: 14px 0 -0.1em;
            text-align: center;
            font-family: "Fraunces", Georgia, "Times New Roman", serif;
            font-size: clamp(5.5rem, 24vw, 19rem);
            font-weight: 800;
            line-height: 0.92;
            letter-spacing: -0.02em;
            color: transparent;
            background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.26), rgba(255, 255, 255, 0) 88%);
            -webkit-background-clip: text;
            background-clip: text;
            pointer-events: none;
            user-select: none;
        }

        .site-footer-top {
            position: absolute;
            right: 24px;
            bottom: 24px;
            z-index: 3;
            display: grid;
            place-items: center;
            width: 46px;
            height: 46px;
            padding: 0;
            color: #fff;
            background: rgba(0, 0, 0, 0.55);
            border: 2px solid rgba(255, 255, 255, 0.85);
            border-radius: 50%;
            cursor: pointer;
            transition: background 0.2s, color 0.2s, border-color 0.2s, transform 0.2s;
        }
        .site-footer-top:hover,
        .site-footer-top:focus-visible {
            color: #111;
            background: var(--f-accent);
            border-color: var(--f-accent);
            transform: translateY(-3px);
        }
        .site-footer-top svg {
            width: 20px;
            height: 20px;
            fill: none;
            stroke: currentColor;
            stroke-width: 2.4;
            stroke-linecap: round;
            stroke-linejoin: round;
        }

        @media (max-width: 720px) {
            body { padding-bottom: 0; }   /* style.css reserves room for the tab bar here; the footer does it instead */
            .site-footer { margin-top: 56px; padding: 52px 0 76px; }  /* room for the phone tab bar */
            .site-footer-grid { grid-template-columns: 1fr 1fr; }
            .site-footer-brand { grid-column: 1 / -1; }
            .site-footer-small { padding-right: 0; margin-top: 36px; }
            .site-footer-top { bottom: 96px; right: 16px; }
        }

        @media (prefers-reduced-motion: reduce) {
            .site-footer::after { animation: none; opacity: 0.7; }
            .site-footer-links a, .site-footer-top { transition: none; }
        }
    `;
    document.head.appendChild(style);

    // ----- Brand: the logo in the navbar, and the icon in the browser tab -----
    const logoLink = document.querySelector(".logo");
    if (logoLink && !logoLink.querySelector("img")) {
        const mark = document.createElement("img");
        mark.src = "images/logo.svg";
        mark.alt = ""; // the word next to it already names the site
        mark.width = 34;
        mark.height = 34;
        const word = document.createElement("span");
        word.textContent = "Lumen";
        logoLink.replaceChildren(mark, word);
    }

    [
        ["icon", "images/logo.svg", "image/svg+xml"],
        ["apple-touch-icon", "images/apple-touch-icon.png", ""],
    ].forEach(([rel, href, type]) => {
        if (document.querySelector('link[rel="' + rel + '"]')) return;
        const link = document.createElement("link");
        link.rel = rel;
        link.href = href;
        if (type) link.type = type;
        document.head.appendChild(link);
    });

    if (!document.querySelector('meta[name="theme-color"]')) {
        const meta = document.createElement("meta");
        meta.name = "theme-color";
        meta.content = "#0e1118";
        document.head.appendChild(meta);
    }

    let footer = document.querySelector("footer");
    if (!footer) {
        footer = document.createElement("footer");
        footer.className = "footer";
        document.body.appendChild(footer);
    }
    footer.classList.add("site-footer");
    footer.replaceChildren();

    // A column with a title and a list of links
    function column(title, items, label) {
        const nav = document.createElement("nav");
        nav.setAttribute("aria-label", label);

        const heading = document.createElement("h2");
        heading.className = "site-footer-title";
        heading.textContent = title;

        const list = document.createElement("div");
        list.className = "site-footer-links";
        items.forEach(([text, href]) => {
            const a = document.createElement("a");
            a.href = href;
            a.textContent = text;
            list.appendChild(a);
        });

        nav.append(heading, list);
        return nav;
    }

    // ----- Brand column -----
    const brand = document.createElement("div");
    brand.className = "site-footer-brand";
    const brandName = document.createElement("h2");
    brandName.className = "site-footer-title";
    brandName.append("Lumen");
    const dot = document.createElement("span");
    dot.textContent = ".";
    brandName.appendChild(dot);
    const tagline = document.createElement("p");
    tagline.className = "site-footer-tagline";
    tagline.textContent = "Movies, TV shows and anime, all in one place.";
    brand.append(brandName, tagline);

    const grid = document.createElement("div");
    grid.className = "site-footer-grid";
    grid.append(brand, column("Browse", BROWSE, "Browse"), column("Pages", LINKS, "Footer"));

    // ----- Credit and copyright -----
    const credit = document.createElement("p");
    credit.append("This product uses the ");
    const tmdb = document.createElement("a");
    tmdb.href = "https://www.themoviedb.org/";
    tmdb.target = "_blank";
    tmdb.rel = "noopener noreferrer";
    tmdb.textContent = "TMDB";
    credit.append(tmdb, " API but is not endorsed or certified by TMDB.");

    const copy = document.createElement("p");
    copy.textContent = "\u00A9 " + new Date().getFullYear() + " Lumen. A learning project by Mulo.";

    const small = document.createElement("div");
    small.className = "site-footer-small";
    small.append(credit, copy);

    const inner = document.createElement("div");
    inner.className = "site-footer-inner";
    inner.append(grid, small);

    // ----- Big faded wordmark -----
    const wordmark = document.createElement("div");
    wordmark.className = "site-footer-mark";
    wordmark.setAttribute("aria-hidden", "true");
    wordmark.textContent = "Lumen";

    // ----- Back to top -----
    const toTop = document.createElement("button");
    toTop.type = "button";
    toTop.className = "site-footer-top";
    toTop.setAttribute("aria-label", "Back to top");
    const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    arrow.setAttribute("viewBox", "0 0 24 24");
    arrow.setAttribute("aria-hidden", "true");
    arrow.innerHTML = '<path d="M12 19V5M5 12l7-7 7 7"/>'; // fixed shape written above, never visitor text
    toTop.appendChild(arrow);
    toTop.addEventListener("click", () => {
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    });

    footer.append(inner, wordmark, toTop);

    // ----- Navbar: clear over the hero, solid once you scroll -----
    const navbar = document.querySelector(".navbar");
    if (navbar) {
        document.body.classList.toggle("has-hero", Boolean(document.querySelector(".hero")));
        const measure = () => document.documentElement.style.setProperty("--nav-h", navbar.offsetHeight + "px");
        const paint = () => navbar.classList.toggle("is-solid", window.scrollY > 40);
        measure();
        paint();
        window.addEventListener("resize", measure);
        window.addEventListener("scroll", paint, { passive: true });
    }

    // ----- Phone: tab bar along the bottom (hidden on bigger screens by the CSS) -----
    const page = window.location.pathname.split("/").pop().replace(".html", "") || "index";
    if (!["login", "profiles"].includes(page)) {
        const TABS = [
            ["Home", "index", "index.html", '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>'],
            ["Browse", "browse", "browse.html?type=movie", '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'],
            ["Search", "search", "search.html", '<path d="M10 3a7 7 0 105.2 11.7l4.5 4.5 1.4-1.4-4.5-4.5A7 7 0 0010 3zm0 2a5 5 0 110 10 5 5 0 010-10z"/>'],
            ["My List", "mylist", "mylist.html", '<path d="M6 3h12v18l-6-4-6 4z"/>'],
            ["Profile", "profiles", "profiles.html", '<path d="M12 12a5 5 0 100-10 5 5 0 000 10zm0 2c-5 0-9 2.5-9 6v2h18v-2c0-3.5-4-6-9-6z"/>'],
        ];
        const bar = document.createElement("nav");
        bar.className = "tabbar";
        bar.setAttribute("aria-label", "Main");
        TABS.forEach(([label, id, href, icon]) => {
            const a = document.createElement("a");
            a.href = href;
            if (id === page) a.setAttribute("aria-current", "page");
            const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            svg.setAttribute("viewBox", "0 0 24 24");
            svg.setAttribute("aria-hidden", "true");
            svg.innerHTML = icon; // fixed shapes written above, never visitor text
            const text = document.createElement("span");
            text.textContent = label;
            a.append(svg, text);
            bar.appendChild(a);
        });
        document.body.appendChild(bar);
    }

    // ----- The floating pill: Home, Movies, TV Shows, Anime and a magnifier (hidden on phones by the CSS) -----
    document.body.dataset.page = page; // lets the CSS treat the search page differently
    if (navbar && !navbar.querySelector(".pill") && !["login", "profiles"].includes(page)) {
        const type = new URLSearchParams(window.location.search).get("type") || "movie";
        const ITEMS = [
            ["Home", "index.html", page === "index"],
            ["Movies", "browse.html?type=movie", page === "browse" && type === "movie"],
            ["TV Shows", "browse.html?type=tv", page === "browse" && type === "tv"],
            ["Anime", "browse.html?type=anime", page === "browse" && type === "anime"],
        ];
        const pill = document.createElement("nav");
        pill.className = "pill";
        pill.setAttribute("aria-label", "Sections");
        ITEMS.forEach(([label, href, current]) => {
            const a = document.createElement("a");
            a.href = href;
            a.textContent = label;
            if (current) a.setAttribute("aria-current", "page");
            pill.appendChild(a);
        });

        const find = document.createElement("a");
        find.href = "search.html";
        find.setAttribute("aria-label", "Search");
        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("viewBox", "0 0 24 24");
        icon.setAttribute("aria-hidden", "true");
        icon.innerHTML = '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>';
        find.appendChild(icon);
        pill.appendChild(find);

        const logoLink = navbar.querySelector(".logo");
        if (logoLink) logoLink.after(pill); else navbar.prepend(pill);
    }
})();