"use client";
"use client"; // uses useState and handles form events, so this runs in the browser

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { button } from "@/app/util/styles";

export default function EditProfileForm({ user }) {
    const router = useRouter();

    // school and program can come back as objects or just ids
// pre-filled with the signed in user, POSTs to /api/account which passes it on to the account service
export default function EditProfileForm({ user }) {
    const router = useRouter();

    // state vars, populated from the user prop. school/program can come back populated or as ids
    const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
    const [startStudyYear, setStartStudyYear] = useState(user.startStudyYear?.toString() || "");
    const [endStudyYear, setEndStudyYear] = useState(user.endStudyYear?.toString() || "");
    const [school, setSchool] = useState(user.school?._id ?? user.school ?? "");
    const [program, setProgram] = useState(user.program?._id ?? user.program ?? "");

    const [schools, setSchools] = useState([]);
    const [programs, setPrograms] = useState([]);

    const [errors, setErrors] = useState({});

    // dropdown options
    const [schools, setSchools] = useState([]);
    const [programs, setPrograms] = useState([]);

    // key/val dictionary of validation errors in the form
    const [errors, setErrors] = useState({});

    // load the schools once
    useEffect(() => {
        fetch("/api/school")
            .then((res) => (res.ok ? res.json() : []))
            .then(setSchools)
            .catch(() => setSchools([]));
    }, []);

    // load the programs whenever the school changes
    useEffect(() => {
        if (!school) return;
        fetch(`/api/program?school=${school}`)
            .then((res) => (res.ok ? res.json() : []))
            .then(setPrograms)
            .catch(() => setPrograms([]));
    }, [school]);

    // picking a new school clears the program, since programs belong to a school
    function handleSchool(e) {
        setSchool(e.target.value);
        setProgram("");
        setPrograms([]);
    }

    function isYear(value) {
        return /^[0-9]{0,4}$/.test(value);
    }

    // only allow up to 4 digits for the years
    function handleYear(setter) {
        return (e) => {
            if (/^[0-9]{0,4}$/.test(e.target.value)) setter(e.target.value);
        };
    }

    // form validation, true when there are no errors
    function validate() {
        const newErrors = {};

        if (startStudyYear && startStudyYear.length !== 4) newErrors.startStudyYear = "Enter a 4 digit year";
        if (endStudyYear && endStudyYear.length !== 4) newErrors.endStudyYear = "Enter a 4 digit year";
        if (startStudyYear && endStudyYear && Number(endStudyYear) < Number(startStudyYear)) {
            newErrors.endStudyYear = "End year can't be before the start year";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!validate()) return;

        const res = await fetch("/api/account", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                avatarUrl: avatarUrl.trim(),
                startStudyYear: startStudyYear ? Number(startStudyYear) : undefined,
                endStudyYear: endStudyYear ? Number(endStudyYear) : undefined,
                school: school || undefined,
                program: program || undefined
            })
        });

        if (!res.ok) {
            alert("Failed to update profile");
            return;
        }

        // refresh so the profile page shows the new details
        // back to the profile, refresh so the server components show the new details
        router.push("/profile");
        router.refresh();
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-md p-4">
            <div className="flex flex-col gap-1">
                <label htmlFor="AvatarUrl">Avatar URL</label>
                <input id="AvatarUrl" className="border rounded p-2" type="text" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="School">School</label>
                <select id="School" className="border rounded p-2" value={school} onChange={handleSchool}>
                    <option value="">Select a school</option>
                    {/* keep the current school selectable even if the list didn't load */}
                    {user.school?._id && !schools.some((s) => s._id === user.school._id) && (
                        <option value={user.school._id}>{user.school.name}</option>
                    )}
                    {schools.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="Program">Program</label>
                <select id="Program" className="border rounded p-2" value={program} onChange={(e) => setProgram(e.target.value)} disabled={!school}>
                    <option value="">Select a program</option>
                    {user.program?._id && program === user.program._id && !programs.some((p) => p._id === user.program._id) && (
                        <option value={user.program._id}>{user.program.name}</option>
                    )}
                    {programs.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="StartStudyYear">Start Year</label>
                <input id="StartStudyYear" className="border rounded p-2" type="text" placeholder="2024" value={startStudyYear} onChange={(e) => isYear(e.target.value) && setStartStudyYear(e.target.value)} />
                {errors.startStudyYear && <p className="text-red-600">{errors.startStudyYear}</p>}
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="EndStudyYear">End Year</label>
                <input id="EndStudyYear" className="border rounded p-2" type="text" placeholder="2028" value={endStudyYear} onChange={(e) => isYear(e.target.value) && setEndStudyYear(e.target.value)} />
                {errors.endStudyYear && <p className="text-red-600">{errors.endStudyYear}</p>}
                <input id="StartStudyYear" className="border rounded p-2" type="text" placeholder="2024" value={startStudyYear} onChange={handleYear(setStartStudyYear)} />
                {errors.startStudyYear && <p className="text-danger">{errors.startStudyYear}</p>}
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="EndStudyYear">End Year</label>
                <input id="EndStudyYear" className="border rounded p-2" type="text" placeholder="2028" value={endStudyYear} onChange={handleYear(setEndStudyYear)} />
                {errors.endStudyYear && <p className="text-danger">{errors.endStudyYear}</p>}
            </div>

            <button className={button.Dark} type="submit">Save</button>
        </form>
    );
}
