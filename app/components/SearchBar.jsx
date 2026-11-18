import Form from "next/form";
import Link from "next/link";
import { button } from "@/app/util/styles";

// search bar for /listings. next/form submits as a GET, so the keyword lands in the url as /listings?search=...
// takes the current search so the input shows it, and so Clear only shows while searching
export default function SearchBar({ search }) {
    return (
        <Form action="/listings" className="flex gap-2 px-4 max-w-xl">
            <label htmlFor="Search" className="sr-only">Search listings</label>
            {/* key resets the input when the search changes (e.g. Clear), next keeps page state between navigations */}
            <input id="Search" key={search} name="search" type="search" defaultValue={search} placeholder="Search listings" maxLength={100} className="flex-1 rounded border-[3px] p-2 focus:outline-2 focus:outline-black" />
            <button type="submit" className={button.Dark}>Search</button>
            {search && <Link href="/listings" className={button.Light}>Clear</Link>}
        </Form>
    );
}
