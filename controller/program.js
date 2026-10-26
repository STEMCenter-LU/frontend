import { Program } from "@/model/program";

// program controller => narrows the program bank as the student types, and checks the final pick
// no "server-only": the sign-up form calls searchPrograms in the browser on every keystroke,
// and the auth controller calls findProgram on the server so only listed programs get saved

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// years for the "started" and "expected to finish" pickers, the account schema stores calendar years
// a function, not a constant: it reads the clock, which Cache Components only allows at render or request time
// finished years are allowed, alumni can sign up too
export function studyYears(now = new Date()) {
    const thisYear = now.getFullYear();
    return {
        start: range(thisYear - 8, thisYear).reverse(),
        end: range(thisYear - 8, thisYear + 8),
        defaultStart: thisYear,
        defaultEnd: thisYear + 4,
    };
}

// "Électrical-Eng." => "electrical eng"
function normalize(value) {
    return String(value ?? "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

const words = (value) => normalize(value).split(" ").filter(Boolean);

// one typo (missing, extra, or wrong letter) allowed once a token is 4+ letters: "sofware", "enginering"
function withinOneEdit(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    let j = 0;
    let edits = 0;
    while (i < a.length && j < b.length) {
        if (a[i] === b[j]) {
            i++;
            j++;
            continue;
        }
        if (++edits > 1) return false;
        if (a.length > b.length) i++;
        else if (b.length > a.length) j++;
        else {
            i++;
            j++;
        }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
}

// does the token start some word? exactly, or with one typo for longer tokens
function tokenMatches(token, word) {
    if (word.startsWith(token)) return "exact";
    if (token.length < 4) return null;
    for (const length of [token.length - 1, token.length, token.length + 1]) {
        if (length <= word.length && withinOneEdit(token, word.slice(0, length))) return "fuzzy";
    }
    return null;
}

const typeLabel = Object.fromEntries(Program.types().map((t) => [t.id, t.label]));

const index = Program.all().map((program, order) => ({
    program,
    order,
    label: normalize(program.label),
    nameWords: words(program.name),
    // everything a student might type for this program
    words: [
        ...words(program.label),
        ...words(program.credentialName),
        ...words(typeLabel[program.type]),
        ...(program.coop ? ["coop", "co", "op"] : []),
        ...program.aliases.flatMap(words),
    ],
    // "cs", "comp sci", "ece" also match as whole phrases
    aliases: program.aliases.map(normalize),
}));

const FUZZY = 4;

// lower is better, FUZZY and up needed a typo allowance; null => not a match
function score(entry, query, tokens) {
    if (entry.label.startsWith(query)) return 0;
    if (entry.aliases.includes(query)) return 1;

    let fuzzy = false;
    for (const token of tokens) {
        const hits = entry.words.map((word) => tokenMatches(token, word)).filter(Boolean);
        if (!hits.length) return null;
        if (!hits.includes("exact")) fuzzy = true;
    }
    const inName = tokens.every((token) => entry.nameWords.some((word) => word.startsWith(token)));
    return (inName ? 2 : 3) + (fuzzy ? FUZZY - 2 : 0);
}

// [{ type: "undergraduate", label: "Undergraduate", programs: [...] }], best matches first in each group
// an empty query lists every program
export function searchPrograms(query) {
    const q = normalize(query);
    const tokens = q.split(" ").filter(Boolean);

    const scored = index
        .map((entry) => ({ entry, score: q ? score(entry, q, tokens) : 0 }))
        .filter((m) => m.score !== null);
    // typo matches only when nothing matched as typed, so "beng" doesn't pull in every "Engineering"
    const exactOnly = scored.some((m) => m.score < FUZZY);
    const matches = scored
        .filter((m) => !exactOnly || m.score < FUZZY)
        .sort((a, b) => a.score - b.score || a.entry.order - b.entry.order)
        .map((m) => m.entry.program);

    return Program.types()
        .map((type) => ({ type: type.id, label: type.label, programs: matches.filter((p) => p.type === type.id) }))
        .filter((group) => group.programs.length);
}

// the program a submitted value names, or null if it isn't one we offer
// accepts the full label or id, or a bare name when only one program has it ("Software Engineering")
export function findProgram(value) {
    const q = normalize(value);
    if (!q) return null;

    const exact = Program.findById(String(value).trim()) ?? Program.all().find((p) => normalize(p.label) === q);
    if (exact) return exact;

    const byName = Program.all().filter((p) => normalize(p.name) === q);
    return byName.length === 1 ? byName[0] : null;
}
