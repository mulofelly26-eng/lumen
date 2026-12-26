
// The footer used on every page: links to About, FAQ and Contact, plus the TMDB credit.
// Add <script src="js/footer.js" defer></script> before </body> on each page.
(function () {
    const LINKS = [
        ["About us", "about.html"],
        ["FAQ", "faq.html"],
        ["Contact", "contact.html"],
    ];
 
    const style = document.createElement("style");
    style.textContent = `
        .logo { display: inline-flex; align-items: center; gap: 10px; }
        .logo img { display: block; border-radius: 8px; }
        .site-footer-links { display: flex; flex-wrap: wrap; gap: 8px 24px; margin-bottom: 16px; }
        .site-footer-links a { color: var(--text); font-weight: 500; transition: color 0.2s; }
        .site-footer-links a:hover { color: var(--accent); }
        .site-footer p { margin: 0 0 6px; font-size: 0.88rem; line-height: 1.5; }
        .site-footer p a { color: var(--accent); }
        .site-footer p a:hover { text-decoration: underline; }
    `;
    document.head.appendChild(style);
 
    // ----- Brand: the logo in the navbar, and the icon in the browser tab -----
    const logoLink = document.querySelector(".logo");
    if (logoLink && !logoLink.querySelector("img")) {
        const mark = document.createElement("img");
        mark.src = "images/logo.svg";
        mark.alt = "";                       // the word next to it already names the site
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
 
    const nav = document.createElement("nav");
    nav.className = "site-footer-links";
    nav.setAttribute("aria-label", "Footer");
    LINKS.forEach(([label, href]) => {
        const a = document.createElement("a");
        a.href = href;
        a.textContent = label;
        nav.appendChild(a);
    });
 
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
 
    footer.append(nav, credit, copy);
 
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
            svg.innerHTML = icon;                       // fixed shapes written above, never visitor text
            const text = document.createElement("span");
            text.textContent = label;
            a.append(svg, text);
            bar.appendChild(a);
        });
        document.body.appendChild(bar);
    }
 
    // ----- The floating pill: Home, Movies, TV Shows, Anime and a magnifier (hidden on phones by the CSS) -----
    document.body.dataset.page = page;                 // lets the CSS treat the search page differently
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