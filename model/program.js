
const TYPES = [
    { id: "undergraduate", label: "Undergraduate" },
    { id: "graduate", label: "Graduate" },
];

const CREDENTIALS = {
    BEng: "Bachelor of Engineering",
    HBSc: "Honours Bachelor of Science",
    MSc: "Master of Science",
    PhD: "Doctor of Philosophy",
};

const PROGRAMS = [
    {
        id: "electrical-engineering-beng",
        type: "undergraduate",
        name: "Electrical Engineering",
        credential: "BEng",
        coop: true,
        aliases: ["EE", "elec"],
    },
    {
        id: "mechatronics-engineering-beng",
        type: "undergraduate",
        name: "Mechatronics Engineering",
        credential: "BEng",
        note: "with diploma in Engineering Technology",
        coop: true,
        aliases: ["mech", "robotics"],
    },
    {
        id: "software-engineering-beng",
        type: "undergraduate",
        name: "Software Engineering",
        credential: "BEng",
        note: "with diploma in Engineering Technology",
        coop: true,
        aliases: ["SE", "SWE", "soft eng"],
    },
    {
        id: "computer-science-hbsc",
        type: "undergraduate",
        name: "Computer Science",
        credential: "HBSc",
        aliases: ["CS", "comp sci", "BSc"],
    },
    {
        id: "computer-science-msc-course",
        type: "graduate",
        name: "Computer Science",
        credential: "MSc",
        track: "Course",
        aliases: ["CS", "comp sci", "masters"],
    },
    {
        id: "computer-science-msc-project",
        type: "graduate",
        name: "Computer Science",
        credential: "MSc",
        track: "Project",
        coop: true,
        aliases: ["CS", "comp sci", "masters"],
    },
    {
        id: "computer-science-msc-thesis",
        type: "graduate",
        name: "Computer Science",
        credential: "MSc",
        track: "Thesis",
        coop: true,
        aliases: ["CS", "comp sci", "masters"],
    },
    {
        id: "electrical-computer-engineering-msc",
        type: "graduate",
        name: "Electrical and Computer Engineering",
        credential: "MSc",
        track: "Thesis",
        aliases: ["ECE", "masters"],
    },
    {
        id: "electrical-computer-engineering-phd",
        type: "graduate",
        name: "Electrical and Computer Engineering",
        credential: "PhD",
        aliases: ["ECE", "doctorate"],
    },
].map((program) => ({
    ...program,
    label: `${program.name} (${[program.credential, program.track].filter(Boolean).join(", ")})`,
    credentialName: CREDENTIALS[program.credential],
    coop: program.coop ?? false,
}));

export const Program = {
    types() {
        return TYPES;
    },

    all() {
        return PROGRAMS;
    },

    findById(id) {
        return PROGRAMS.find((program) => program.id === id) ?? null;
    },
};
