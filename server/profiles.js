// Netflix-style profiles. Every profile is a row in the users table that points to the account
// owner (parent_id), so each profile gets its own My List and Continue watching with no other changes.
const express = require("express");
const crypto = require("crypto");
const pool = require("./db");
const { requireAuth, startSession } = require("./auth");

const router = express.Router();
router.use(requireAuth);

const COLORS = ["#3b82f6", "#f2b23c", "#e5484d", "#30a46c", "#8e4ec6", "#12a594"];
const MAX_PROFILES = 5;

// The account owner first (the main profile), then the others in the order they were made
async function listProfiles(acct) {
    const [rows] = await pool.execute(
        `SELECT id, COALESCE(display_name, username) AS name, color, (parent_id IS NULL) AS is_main
         FROM users WHERE id = ? OR parent_id = ?
         ORDER BY (parent_id IS NULL) DESC, id`,
        [acct, acct]
    );
    return rows.map((r) => ({ id: r.id, name: r.name, color: r.color, isMain: Boolean(r.is_main) }));
}

// GET /api/profiles
router.get("/", async (req, res, next) => {
    try {
        res.json({ active: req.user.id, profiles: await listProfiles(req.user.acct) });
    } catch (err) { next(err); }
});

// POST /api/profiles   { name, color }
router.post("/", async (req, res, next) => {
    try {
        const name = String((req.body && req.body.name) || "").trim();
        const color = COLORS.includes(req.body && req.body.color) ? req.body.color : COLORS[0];

        if (!/^[\p{L}\p{N} _-]{1,30}$/u.test(name)) {
            return res.status(400).json({ error: "A profile name has 1 to 30 letters, numbers, spaces, - or _." });
        }

        const profiles = await listProfiles(req.user.acct);
        if (profiles.length >= MAX_PROFILES) {
            return res.status(400).json({ error: `An account can have up to ${MAX_PROFILES} profiles.` });
        }
        if (profiles.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
            return res.status(409).json({ error: "You already have a profile with that name." });
        }

        // Profiles can't log in: the e-mail is not a real address and the hash is not a real hash
        const tag = crypto.randomBytes(8).toString("hex");
        const [result] = await pool.execute(
            "INSERT INTO users (username, email, password_hash, parent_id, display_name, color) VALUES (?, ?, ?, ?, ?, ?)",
            ["p_" + tag, tag + "@profile.invalid", "no-login", req.user.acct, name, color]
        );
        res.status(201).json({ id: result.insertId, name, color, isMain: false });
    } catch (err) { next(err); }
});

// POST /api/profiles/select   { id }  ->  "Who's watching?": switches the session to that profile
router.post("/select", async (req, res, next) => {
    try {
        const id = Number(req.body && req.body.id);
        const profile = (await listProfiles(req.user.acct)).find((p) => p.id === id);
        if (!profile) return res.status(404).json({ error: "Profile not found." });

        startSession(res, { id: profile.id, username: profile.name, acct: req.user.acct, color: profile.color });
        res.json(profile);
    } catch (err) { next(err); }
});

// DELETE /api/profiles/5  ->  also removes that profile's list and history
router.delete("/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Invalid profile id." });
        if (id === req.user.acct) return res.status(400).json({ error: "The main profile can't be deleted." });

        const [result] = await pool.execute("DELETE FROM users WHERE id = ? AND parent_id = ?", [id, req.user.acct]);
        if (result.affectedRows === 0) return res.status(404).json({ error: "Profile not found." });

        if (req.user.id === id) {                    // deleted the one in use: go back to the main profile
            const main = (await listProfiles(req.user.acct))[0];
            startSession(res, { id: main.id, username: main.name, acct: req.user.acct, color: main.color });
        }
        res.json({ deleted: true });
    } catch (err) { next(err); }
});

module.exports = router;
