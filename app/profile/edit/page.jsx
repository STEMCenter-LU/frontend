import { Suspense } from "react";
import { cookies } from "next/headers";
import { getUser } from "@/app/util/functions";
import EditProfileForm from "@/app/components/EditProfileForm";

export default function EditProfilePage() {
  return (
    <div>
      <h1>Edit Profile</h1>
      {/* cookies() has to be read inside Suspense because cacheComponents is on */}
      <Suspense fallback={<p>Loading profile...</p>}>
        <EditProfile />
      </Suspense>
    </div>
  );
}

async function EditProfile() {
  const token = (await cookies()).get("authToken")?.value;

  const user = await getUser(token);
  if (!user) return <p>Couldn&apos;t load your profile.</p>;

  return <EditProfileForm user={user} />;
}
