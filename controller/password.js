
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const PASSWORD_RULES = [
    { id: "length", label: `At least ${PASSWORD_MIN} characters`, test: (password) => password.length >= PASSWORD_MIN },
    { id: "upper", label: "One uppercase letter", test: (password) => /\p{Lu}/u.test(password) },
    { id: "number", label: "One number", test: (password) => /\p{N}/u.test(password) },
    { id: "special", label: "One special character (e.g. ! @ # $)", test: (password) => /[^\p{L}\p{N}\s]/u.test(password) },
];

export function passwordChecklist(password) {
    return PASSWORD_RULES.map(({ id, label, test }) => ({ id, label, met: test(String(password ?? "")) }));
}

export function checkPassword(password) {
    const value = String(password ?? "");
    if (value.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
    const missing = PASSWORD_RULES.filter((rule) => !rule.test(value)).map((rule) => rule.label.toLowerCase());
    if (!missing.length) return null;
    return `Password needs ${missing.join(", ").replace(/, ([^,]*)$/, " and $1")}.`;
}
