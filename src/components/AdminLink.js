import Link from "next/link";

// The admin lock, in the footer line under the gate.
export default function AdminLink({ label = "Admin portal" }) {
    return (
        <Link href="/admin" className="admin-link-btn" title={label} aria-label={label}>
            <i className="fa-solid fa-lock" aria-hidden="true"></i>
        </Link>
    );
}
