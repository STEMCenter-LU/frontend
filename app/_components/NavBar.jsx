import Link from "next/link";
import { button } from "@/app/util/styles";

export function NavBar () {
    return (
        <header className="flex flex-auto ">
            <h1 className={``}>STEM Center</h1>

            <div className="flex">
                {/*{ //Dynamic based on perm level*/}
                {/*    user.type === "" && <Link href="/admin" className={button.Light}>Admin</Link>*/}
                {/*}*/}
                <br className={`rotate-90 bg-white`}/>

                <Link href="/listings" className={button.Light}>Listings</Link>
                <Link href="/my-listings" className={button.Medium}>My Listings</Link>

                <br className={`rotate-90`}/>
                <button className={button.Dark}>Sign out</button>
            </div>
        </header>
    )
}