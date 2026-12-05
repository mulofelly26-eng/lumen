const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const pool = require("./db");
const { requireAuth, startSession } = require("./auth");
const { limiterKey } = require("./security");

const router = express.Router();
router.use(requireAuth);

const COLORS = ["#3b82f6", "#f2b23c", "#e5484d", "#30a46c", "#8e4ec6", "#12a594"];
const MAX_PROFILES = 5;
const ADULT_AGE = 18;           // an account owner who has not set an age

// Only wrong passwords count: 10 per 15 minutes
const passwordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, keyGenerator: limiterKey,
    standardHeaders: true, legacyHeaders: false,
    message: { error: "Too many wrong passwords. Please try again in 15 minutes." },
});

async function listProfiles(acct) {
    const [rows] = await pool.execute(
        `SELECT id, COALESCE(display_name, username) AS name, color, age, (parent_id IS NULL) AS is_main
         FROM users WHERE id = ? OR parent_id = ?
         ORDER BY (parent_id IS NULL) DESC, id`,
        [acct, acct]
    );
    return rows.map((r) => ({ id: r.id, name: r.name, color: r.color, age: r.age ?? ADULT_AGE, isMain: Boolean(r.is_main) }));
}

// Without the account password, nobody can raise an age limit by editing or switching profiles
async function passwordOk(req, res) {
    const password = String((req.body && req.body.password) || "");
    const [rows] = await pool.execute("SELECT password_hash FROM users WHERE id = ?", [req.user.acct]);
    if (password && rows.length && (await bcrypt.compare(password, rows[0].password_hash))) return true;
    res.status(403).json({ error: "That password is not correct.", needsPassword: true });
    return false;
}

function readAge(value) {
    const n = Number(value);
    return Number.isInteger(n) && n >= 1 && n <= 99 ? n : null;
}

const NAME_PATTERN = /^[\p{L}\p{N} _-]{1,30}$/u;

// GET /api/profiles
router.get("/", async (req, res, next) => {
    try {
        res.json({ active: req.user.id, activeAge: req.user.age ?? ADULT_AGE, profiles: await listProfiles(req.user.acct) });
    } catch (err) { next(err); }
});

// POST /api/profiles   { name, age, color, password }
router.post("/", passwordLimiter, async (req, res, next) => {
    try {
        const name = String((req.body && req.body.name) || "").trim();
        const age = readAge(req.body && req.body.age);
        const color = COLORS.includes(req.body && req.body.color) ? req.body.color : COLORS[0];

        if (!NAME_PATTERN.test(name)) return res.status(400).json({ error: "A profile name has 1 to 30 letters, numbers, spaces, - or _." });
        if (age === null) return res.status(400).json({ error: "Enter an age between 1 and 99." });

        const profiles = await listProfiles(req.user.acct);
        if (profiles.length >= MAX_PROFILES) return res.status(400).json({ error: `An account can have up to ${MAX_PROFILES} profiles.` });
        if (profiles.some((p) => p.name.toLowerCase() === name.toLowerCase())) return res.status(409).json({ error: "You already have a profile with that name." });
        if (!(await passwordOk(req, res))) return;

        const tag = crypto.randomBytes(8).toString("hex");
        const [result] = await pool.execute(
            "INSERT INTO users (username, email, password_hash, parent_id, display_name, color, age) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ["p_" + tag, tag + "@profile.invalid", "no-login", req.user.acct, name, color, age]
        );
        res.status(201).json({ id: result.insertId, name, color, age, isMain: false });
    } catch (err) { next(err); }
});

// PUT /api/profiles/5   { age, color, name (not for the main profile), password }
router.put("/:id", passwordLimiter, async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const age = readAge(req.body && req.body.age);
        const color = COLORS.includes(req.body && req.body.color) ? req.body.color : null;
        const profiles = await listProfiles(req.user.acct);
        const profile = profiles.find((p) => p.id === id);

        if (!profile) return res.status(404).json({ error: "Profile not found." });
        if (age === null) return res.status(400).json({ error: "Enter an age between 1 and 99." });

        let name = profile.name;
        if (!profile.isMain && req.body && req.body.name !== undefined) {
            name = String(req.body.name).trim();
            if (!NAME_PATTERN.test(name)) return res.status(400).json({ error: "A profile name has 1 to 30 letters, numbers, spaces, - or _." });
            if (profiles.some((p) => p.id !== id && p.name.toLowerCase() === name.toLowerCase())) return res.status(409).json({ error: "You already have a profile with that name." });
        }
        if (!(await passwordOk(req, res))) return;

        const newColor = color || profile.color;
        if (profile.isMain) await pool.execute("UPDATE users SET age = ?, color = ? WHERE id = ?", [age, newColor, id]);
        else await pool.execute("UPDATE users SET age = ?, color = ?, display_name = ? WHERE id = ? AND parent_id = ?", [age, newColor, name, id, req.user.acct]);

        if (req.user.id === id) startSession(res, { id, username: name, acct: req.user.acct, color: newColor, age });
        res.json({ id, name, color: newColor, age, isMain: profile.isMain });
    } catch (err) { next(err); }
});

// POST /api/profiles/select   { id, password? }
// Switching to a profile with a HIGHER age than the one in use needs the account password.
router.post("/select", passwordLimiter, async (req, res, next) => {
    try {
        const id = Number(req.body && req.body.id);
        const profile = (await listProfiles(req.user.acct)).find((p) => p.id === id);
        if (!profile) return res.status(404).json({ error: "Profile not found." });

        if (profile.age > (req.user.age ?? ADULT_AGE) && !(await passwordOk(req, res))) return;

        startSession(res, { id: profile.id, username: profile.name, acct: req.user.acct, color: profile.color, age: profile.age });
        res.json(profile);
    } catch (err) { next(err); }
});

// DELETE /api/profiles/5   { password }   (also removes that profile's list and history)
router.delete("/:id", passwordLimiter, async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Invalid profile id." });
        if (id === req.user.acct) return res.status(400).json({ error: "The main profile can't be deleted." });
        if (!(await passwordOk(req, res))) return;

        const [result] = await pool.execute("DELETE FROM users WHERE id = ? AND parent_id = ?", [id, req.user.acct]);
        if (result.affectedRows === 0) return res.status(404).json({ error: "Profile not found." });

        if (req.user.id === id) {                       // deleted the one in use: back to the main profile
            const main = (await listProfiles(req.user.acct))[0];
            startSession(res, { id: main.id, username: main.name, acct: req.user.acct, color: main.color, age: main.age });
        }
        res.json({ deleted: true });
    } catch (err) { next(err); }
});

module.exports = router;