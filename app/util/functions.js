import { redirect} from "next/navigation";
import jwt from "jsonwebtoken";

export const getUser = async (token) => {
    if (!token) redirect("/"); // TODO: send to the sign in page once it exists

    // pull the user id out of the jwt payload ({ id, email, roles, ip }).
    // decode only reads it, it doesn't verify. that's fine, the listing service verifies the token itself
    const payload = jwt.decode(token);
    if (!payload?.id) redirect("/"); // cookie isn't a valid jwt

    else return payload;
}

export const validate ()
