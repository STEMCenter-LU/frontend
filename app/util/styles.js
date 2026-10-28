// shared base so all three buttons are the same size/shape, only the colours change
const buttonBase = "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-zinc-400 disabled:pointer-events-none disabled:opacity-50";

export const button = {
    Light: `${buttonBase} bg-white text-zinc-900 border border-zinc-300 hover:bg-zinc-100 active:bg-zinc-200`,
    Medium: `${buttonBase} bg-zinc-500 text-white hover:bg-zinc-600 active:bg-zinc-700`,
    Dark: `${buttonBase} bg-zinc-900 text-white hover:bg-zinc-700 active:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300`
};

// grid of square listing cards, used by /listings and /my-listings
export const gallery = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4";
