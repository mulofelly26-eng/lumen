// Age limits. Every title has a min_age (from its TMDB rating) and every profile has an age.
// A profile only receives the titles it is old enough for.
const { optionalAuth } = require("./auth");

const UNRATED_AGE = 16;       // titles without a rating are treated as 16+
const ANONYMOUS_AGE = 18;     // visitors who are not logged in see everything (change to 13 to be stricter)
const ADULT_AGE = 18;         // accounts and profiles with no age set

function viewerAge(req) {
    if (!req.user) return ANONYMOUS_AGE;
    return Number.isInteger(req.user.age) ? req.user.age : ADULT_AGE;
}

const allowed = (item, age) => (item.min_age ?? UNRATED_AGE) <= age;

// Wraps res.json for every /api route. Lists lose the titles that are too old for the profile,
// and a single title that is too old is refused. It only touches data that has a min_age field.
function ageFilter(req, res, next) {
    const original = res.json.bind(res);

    res.json = (body) => {
        const age = viewerAge(req);

        if (Array.isArray(body)) {
            body = body.filter((item) => !item || typeof item !== "object" || !("min_age" in item) || allowed(item, age));
        } else if (body && typeof body === "object" && "min_age" in body && !allowed(body, age)) {
            res.status(403);
            body = { error: "This title is not available for this profile's age." };
        }
        return original(body);
    };
    next();
}

module.exports = { ageGate: [optionalAuth, ageFilter], viewerAge };
