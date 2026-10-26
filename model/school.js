import "server-only";

// school model => the schools students can sign up from, matched on their email domain
// a fixed bank until the account service models schools ("TODO make schools modal" in its user schema);
// the STEM Hub program bank only covers Lakehead, so it's the only entry
const SCHOOLS = [{ id: "lakehead-university", name: "Lakehead University", domains: ["lakeheadu.ca"] }];

export const School = {
    all() {
        return SCHOOLS;
    },

    findById(id) {
        return SCHOOLS.find((school) => school.id === id) ?? null;
    },

    findByEmail(email) {
        const domain = String(email ?? "").split("@").pop().trim().toLowerCase();
        return SCHOOLS.find((school) => school.domains.includes(domain)) ?? null;
    },
};
