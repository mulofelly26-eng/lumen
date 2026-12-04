const PALETTE = ["#3b82f6", "#f2b23c", "#e5484d", "#30a46c", "#8e4ec6", "#12a594"];
const MAX_PROFILES = 5;

const grid = document.getElementById("profiles");
const form = document.getElementById("add-form");
const nameInput = document.getElementById("p-name");
const msg = document.getElementById("msg");
const manageBtn = document.getElementById("manage");
let managing = false;

// Where to go after choosing: only pages of this site
function nextPage() {
    const next = new URLSearchParams(window.location.search).get("next") || "";
    return /^[a-z0-9_-]+\.html(\?[\w=&%-]*)?$/i.test(next) ? next : "index.html";
}

async function api(url, method = "GET", body) {
    const res = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401) {
        window.location.href = "login.html?next=profiles.html";
        throw new Error("Please log in.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
    return data;
}

function avatar(text, color) {
    const a = document.createElement("span");
    a.className = "who-avatar";
    if (color) a.style.background = color;
    a.textContent = text;
    return a;
}

function tile(profile) {
    const box = document.createElement("div");
    box.className = "who";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "who-tile";
    const label = document.createElement("span");
    label.textContent = profile.name;               // textContent keeps odd names from breaking the page
    button.append(avatar(Array.from(profile.name)[0].toUpperCase(), profile.color), label);

    button.addEventListener("click", async () => {
        if (managing) return;
        try {
            await api("/api/profiles/select", "POST", { id: profile.id });
            window.location.href = nextPage();
        } catch (error) { msg.textContent = error.message; }
    });
    box.appendChild(button);

    if (managing && !profile.isMain) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "who-delete";
        del.textContent = "Delete";
        let armed = false;
        del.addEventListener("click", async () => {
            if (!armed) { armed = true; del.textContent = "Click again to delete"; return; }
            try { await api("/api/profiles/" + profile.id, "DELETE"); render(); }
            catch (error) { msg.textContent = error.message; }
        });
        box.appendChild(del);
    }
    return box;
}

function addTile() {
    const box = document.createElement("div");
    box.className = "who who-add";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "who-tile";
    const label = document.createElement("span");
    label.textContent = "Add profile";
    button.append(avatar("+"), label);
    button.addEventListener("click", () => { form.hidden = false; nameInput.focus(); });
    box.appendChild(button);
    return box;
}

async function render() {
    msg.textContent = "";
    const data = await api("/api/profiles");
    grid.replaceChildren(...data.profiles.map(tile));
    if (!managing && data.profiles.length < MAX_PROFILES) grid.appendChild(addTile());
    manageBtn.hidden = data.profiles.length < 2;
    manageBtn.textContent = managing ? "Done" : "Manage profiles";
}

// Colour choices
PALETTE.forEach((color, i) => {
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "color";
    input.id = "c" + i;
    input.value = color;
    input.checked = i === 0;
    const label = document.createElement("label");
    label.htmlFor = input.id;
    label.style.background = color;
    label.title = "Colour " + (i + 1);
    document.getElementById("swatches").append(input, label);
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
        await api("/api/profiles", "POST", {
            name: nameInput.value,
            color: form.querySelector("input[name=color]:checked").value,
        });
        form.reset();
        form.hidden = true;
        render();
    } catch (error) { msg.textContent = error.message; }
});

document.getElementById("cancel").addEventListener("click", () => { form.hidden = true; form.reset(); msg.textContent = ""; });
manageBtn.addEventListener("click", () => { managing = !managing; render(); });

render().catch((error) => { msg.textContent = error.message; });
