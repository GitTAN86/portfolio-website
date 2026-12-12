"use client";
import { useEffect, useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

const CLOSE_AFTER_SUCCESS_MS = 3000;

// A native <dialog> opened with showModal() keeps keyboard focus inside it,
// makes the page behind inert, and closes on Escape.
export default function FeedbackModal() {
    const dialogRef = useRef(null);
    const triggerRef = useRef(null);
    const closeTimerRef = useRef(null);
    // Whatever opened the dialog gets focus back (the floating button, or
    // the journey's postcard via the "open-feedback" event).
    const returnFocusRef = useRef(null);

    const [status, setStatus] = useState("idle"); // idle | sending | sent | failed
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");

    const openDialog = (returnFocusTo) => {
        const dialog = dialogRef.current;
        if (!dialog || dialog.open) return;
        returnFocusRef.current = returnFocusTo || triggerRef.current;
        setStatus("idle");
        dialog.showModal();
    };

    useEffect(() => {
        const onOpenRequest = (event) => {
            const dialog = dialogRef.current;
            if (!dialog || dialog.open) return;
            returnFocusRef.current = event.detail?.returnFocusTo || triggerRef.current;
            setStatus("idle");
            dialog.showModal();
        };
        window.addEventListener("open-feedback", onOpenRequest);
        return () => window.removeEventListener("open-feedback", onOpenRequest);
    }, []);

    const closeDialog = () => dialogRef.current?.close();

    const handleClose = () => {
        clearTimeout(closeTimerRef.current);
        (returnFocusRef.current?.isConnected ? returnFocusRef.current : triggerRef.current)?.focus();
    };

    // A click on the dialog element itself (not its content) is a click on the backdrop.
    const handleBackdropClick = (event) => {
        if (event.target === dialogRef.current) closeDialog();
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setStatus("sending");

        try {
            await emailjs.send(
                "service_portfolio_bahman",
                "template_27ket2s",
                { from_name: name, from_email: email, message },
                "ic3wP678PlaFs5XEg"
            );

            if (db) {
                await addDoc(collection(db, "feedback"), {
                    name,
                    email,
                    message,
                    timestamp: serverTimestamp(),
                });
            }

            setStatus("sent");
            setName("");
            setEmail("");
            setMessage("");
            closeTimerRef.current = setTimeout(closeDialog, CLOSE_AFTER_SUCCESS_MS);
        } catch (err) {
            console.error(err);
            setStatus("failed");
        }
    };

    const isSending = status === "sending";

    return (
        <>
            <button ref={triggerRef} type="button" className="floating-btn" onClick={() => openDialog()}>
                <i className="fa-solid fa-comment-dots" aria-hidden="true"></i>
                <span className="floating-btn__label">Feedback</span>
            </button>

            <dialog
                ref={dialogRef}
                className="feedback-dialog"
                aria-labelledby="feedback-title"
                aria-describedby="feedback-description"
                onClose={handleClose}
                onClick={handleBackdropClick}
            >
                <div className="modal-content glass-card">
                    <button type="button" className="close-btn" onClick={closeDialog} aria-label="Close feedback form">
                        <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                    </button>

                    <div className="feedback-dialog__header">
                        <div className="feedback-dialog__icon" aria-hidden="true">
                            <i className="fa-solid fa-paper-plane"></i>
                        </div>
                        <h2 id="feedback-title">Leave Feedback</h2>
                        <p id="feedback-description">Your thoughts help me improve!</p>
                    </div>

                    <form id="feedbackForm" onSubmit={handleSubmit}>
                        <div className="form-field">
                            <label htmlFor="feedback-name">Name</label>
                            <input
                                id="feedback-name"
                                type="text"
                                autoComplete="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-field">
                            <label htmlFor="feedback-email">Email</label>
                            <input
                                id="feedback-email"
                                type="email"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-field">
                            <label htmlFor="feedback-message">Message</label>
                            <textarea
                                id="feedback-message"
                                rows="4"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                required
                            />
                        </div>
                        <button type="submit" className="submit-btn" disabled={isSending} aria-disabled={isSending}>
                            {isSending ? "Sending…" : "Send Message"}
                        </button>
                    </form>

                    <p className={`form-status form-status--${status}`} role="status" aria-live="polite">
                        {status === "sending" && "Sending your message…"}
                        {status === "sent" && "Thank you, your feedback was sent."}
                        {status === "failed" &&
                            "Your message couldn’t be sent. Check your connection and try again."}
                    </p>
                </div>
            </dialog>
        </>
    );
}
