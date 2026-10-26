// password controller => the rules a new password must meet
// no "server-only": the password field ticks these off as the student types, and the auth controller
// checks them again before calling the backend (which also screens out breached passwords)

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const PASSWORD_RULES = [
    { id: "length", label: `At least ${PASSWORD_MIN} characters`, test: (password) => password.length >= PASSWORD_MIN },
    { id: "upper", label: "One uppercase letter", test: (password) => /\p{Lu}/u.test(password) },
    { id: "number", label: "One number", test: (password) => /\p{N}/u.test(password) },
    // anything that isn't a letter, number or space: ! @ # $ % & * ? - _ …
    { id: "special", label: "One special character (e.g. ! @ # $)", test: (password) => /[^\p{L}\p{N}\s]/u.test(password) },
];

// [{ id, label, met }] for the field's checklist
export function passwordChecklist(password) {
    return PASSWORD_RULES.map(({ id, label, test }) => ({ id, label, met: test(String(password ?? "")) }));
}

// a message for the first rule the password misses, or null when it meets them all
export function checkPassword(password) {
    const value = String(password ?? "");
    if (value.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
    const missing = PASSWORD_RULES.filter((rule) => !rule.test(value)).map((rule) => rule.label.toLowerCase());
    if (!missing.length) return null;
    return `Password needs ${missing.join(", ").replace(/, ([^,]*)$/, " and $1")}.`;
}
