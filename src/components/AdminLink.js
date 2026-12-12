import Link from "next/link";

export default function AdminLink() {
    return (
        <Link href="/admin" className="admin-link-btn" title="Admin portal" aria-label="Admin portal">
            <i className="fa-solid fa-lock" aria-hidden="true"></i>
        </Link>
    );
}
