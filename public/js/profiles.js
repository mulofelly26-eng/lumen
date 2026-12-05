const PALETTE = ["#3b82f6", "#f2b23c", "#e5484d", "#30a46c", "#8e4ec6", "#12a594"];
const MAX_PROFILES = 5;

const grid = document.getElementById("profiles");
const form = document.getElementById("add-form");
const formTitle = document.getElementById("form-title");
const nameInput = document.getElementById("p-name");
const ageInput = document.getElementById("p-age");
const pwForm = document.getElementById("pw-form");
const pwText = document.getElementById("pw-text");
const pwInput = document.getElementById("pw-input");
const msg = document.getElementById("msg");
const manageBtn = document.getElementById("manage");

let managing = false;
let editing = null;          // the profile being edited, or null when adding
let activeAge = 18;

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

// Asks for the account password and resolves with it, or with null if the visitor cancels
function askPassword(reason) {
    return new Promise((resolve) => {
        pwText.textContent = reason;
        pwInput.value = "";
        pwForm.hidden = false;
        pwInput.focus();
        const done = (value) => { pwForm.hidden = true; pwForm.onsubmit = null; document.getElementById("pw-cancel").onclick = null; resolve(value); };
        pwForm.onsubmit = (event) => { event.preventDefault(); done(pwInput.value); };
        document.getElementById("pw-cancel").onclick = () => done(null);
    });
}

function avatar(text, color) {
    const a = document.createElement("span");
    a.className = "who-avatar";
    if (color) a.style.background = color;
    a.textContent = text;
    return a;
}

function smallButton(className, text, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = className;
    b.textContent = text;
    b.addEventListener("click", onClick);
    return b;
}

async function choose(profile) {
    try {
        let password;
        if (profile.age > activeAge) {
            password = await askPassword("This profile is for an older age than the one in use. Enter your account password.");
            if (password === null) return;
        }
        await api("/api/profiles/select", "POST", { id: profile.id, password });
        window.location.href = nextPage();
    } catch (error) { msg.textContent = error.message; }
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
    button.addEventListener("click", () => { if (!managing) choose(profile); });

    const age = document.createElement("span");
    age.className = "who-age";
    age.textContent = "Age " + profile.age;
    box.append(button, age);

    if (managing) {
        const row = document.createElement("div");
        row.className = "who-buttons";
        row.appendChild(smallButton("who-edit", "Edit", () => openForm(profile)));

        if (!profile.isMain) {
            let armed = false;
            const del = smallButton("who-delete", "Delete", async () => {
                if (!armed) { armed = true; del.textContent = "Click again to delete"; return; }
                const password = await askPassword("Enter your account password to delete " + profile.name + ".");
                if (password === null) { armed = false; del.textContent = "Delete"; return; }
                try { await api("/api/profiles/" + profile.id, "DELETE", { password }); render(); }
                catch (error) { msg.textContent = error.message; }
            });
            row.appendChild(del);
        }
        box.appendChild(row);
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
    button.addEventListener("click", () => openForm(null));
    box.appendChild(button);
    return box;
}

function openForm(profile) {
    editing = profile;
    msg.textContent = "";
    formTitle.textContent = profile ? "Edit " + profile.name : "Add profile";
    nameInput.value = profile ? profile.name : "";
    nameInput.disabled = Boolean(profile && profile.isMain);      // the main profile keeps the account's name
    ageInput.value = profile ? profile.age : "";
    const color = profile ? profile.color : PALETTE[0];
    const radio = form.querySelector(`input[name=color][value="${color}"]`);
    if (radio) radio.checked = true;
    form.hidden = false;
    (profile && profile.isMain ? ageInput : nameInput).focus();
}

async function render() {
    msg.textContent = "";
    const data = await api("/api/profiles");
    activeAge = data.activeAge;
    grid.replaceChildren(...data.profiles.map(tile));
    if (!managing && data.profiles.length < MAX_PROFILES) grid.appendChild(addTile());
    manageBtn.hidden = false;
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
    const age = Number(ageInput.value);
    if (!Number.isInteger(age) || age < 1 || age > 99) { msg.textContent = "Enter an age between 1 and 99."; return; }

    const password = await askPassword("Enter your account password to save this profile.");
    if (password === null) return;

    const body = { name: nameInput.value, age, color: form.querySelector("input[name=color]:checked").value, password };
    try {
        if (editing) await api("/api/profiles/" + editing.id, "PUT", body);
        else await api("/api/profiles", "POST", body);
        form.hidden = true;
        render();
    } catch (error) { msg.textContent = error.message; }
});

document.getElementById("cancel").addEventListener("click", () => { form.hidden = true; msg.textContent = ""; });
manageBtn.addEventListener("click", () => { managing = !managing; render(); });

render().catch((error) => { msg.textContent = error.message; });