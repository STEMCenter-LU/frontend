"use client"; // needs state for the selects, so this runs in the browser

import { useState } from "react";
import { USER_ROLES } from "@/types/user";
import { errorMessage } from "@/app/util/errors";

// users can hold several roles, show the highest one
const highestRole = (user) => [...USER_ROLES].reverse().find((role) => user.roles?.includes(role)) ?? "student";

export default function UserRoles({ users, currentUserId }) {
    // null from the server = the account service couldn't be reached
    const [rows, setRows] = useState(users ?? []);
    const [busyId, setBusyId] = useState(null);
    const [message, setMessage] = useState(""); // the aria-live status line
    const [failed, setFailed] = useState(false);

    if (users === null) {
        return <p className="p-4 text-muted">Couldn&apos;t load users right now. Try again in a moment.</p>;
    }

    async function changeRole(user, role) {
        setBusyId(user._id);
        setFailed(false);
        setMessage("");

        let res = null;
        try {
            res = await fetch(`/api/account/${user._id}/role`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role }),
            });
        } catch {
            // network error, handled below
        }
        setBusyId(null);

        if (!res?.ok) {
            setFailed(true);
            setMessage(res ? await errorMessage(res) : "Couldn't change the role. Try again.");
            return;
        }

        const updated = await res.json();
        setRows(rows.map((r) => (r._id === updated._id ? updated : r)));
        setMessage(`${updated.firstName} ${updated.lastName} is now ${role}`);
    }

    return (
        <div className="mx-auto max-w-4xl p-4">
            <h1 className="mb-1 text-xl font-bold">Users</h1>
            <p className="mb-4 text-sm text-muted">A new role applies the next time that person signs in, because roles are kept in their login for up to an hour.</p>

            <p role="status" aria-live="polite" className={`mb-2 min-h-5 text-sm ${failed ? "text-danger" : "text-muted"}`}>{message}</p>

            <div className="overflow-x-auto rounded-lg border border-border bg-surface">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-muted">
                        <tr>
                            <th className="p-3 font-medium">Name</th>
                            <th className="p-3 font-medium">Email</th>
                            <th className="p-3 font-medium">Role</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((user) => {
                            const isSelf = user._id === currentUserId;
                            return (
                                <tr key={user._id} className="border-b border-border last:border-0">
                                    <td className="p-3">{user.firstName} {user.lastName}{isSelf ? " (you)" : ""}</td>
                                    <td className="p-3 text-muted">{user.email}</td>
                                    <td className="p-3">
                                        <select
                                            aria-label={`Role for ${user.firstName} ${user.lastName}`}
                                            className="rounded border border-border bg-background p-2 disabled:opacity-50"
                                            value={highestRole(user)}
                                            onChange={(e) => changeRole(user, e.target.value)}
                                            disabled={isSelf || busyId === user._id}
                                        >
                                            {USER_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                                        </select>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
