// shared base so all three buttons are the same size/shape, only the colours change
const buttonBase = "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50";

export const button = {
    Light: `${buttonBase} bg-surface text-foreground border border-border hover:bg-background active:bg-border`,
    Medium: `${buttonBase} bg-accent text-foreground hover:bg-accent/85 active:bg-accent/75`,
    Dark: `${buttonBase} bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-hover`,
    Danger: `${buttonBase} bg-danger text-white hover:bg-danger/85 active:bg-danger/75`
};

// grid of square listing cards, used by /listings and /my-listings
export const gallery = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4";
