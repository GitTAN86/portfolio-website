"use client";
import { useEffect, useRef, useState } from "react";
import { journeyLabels } from "@/lib/journey/labels";
import { sendFeedback } from "@/lib/sendFeedback";

const CLOSE_AFTER_SUCCESS_MS = 3000;

// A native <dialog> opened with showModal() keeps keyboard focus inside it,
// makes the page behind inert, and closes on Escape. It is opened by the
// Journey's postcard (the "open-feedback" event) and speaks the page language.
export default function FeedbackModal({ locale = "en" }) {
    const labels = journeyLabels(locale);
    const dialogRef = useRef(null);
    const closeTimerRef = useRef(null);
    // Whatever opened the dialog gets focus back.
    const returnFocusRef = useRef(null);

    const [status, setStatus] = useState("idle"); // idle | sending | sent | failed
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        const onOpenRequest = (event) => {
            const dialog = dialogRef.current;
            if (!dialog || dialog.open) return;
            returnFocusRef.current = event.detail?.returnFocusTo || document.activeElement;
            setStatus("idle");
            dialog.showModal();
        };
        window.addEventListener("open-feedback", onOpenRequest);
        return () => window.removeEventListener("open-feedback", onOpenRequest);
    }, []);

    const closeDialog = () => dialogRef.current?.close();

    const handleClose = () => {
        clearTimeout(closeTimerRef.current);
        if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
    };

    // A click on the dialog element itself (not its content) is a click on the backdrop.
    const handleBackdropClick = (event) => {
        if (event.target === dialogRef.current) closeDialog();
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setStatus("sending");

        try {
            await sendFeedback({ name, email, message });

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
            <dialog
                ref={dialogRef}
                className="feedback-dialog"
                aria-labelledby="feedback-title"
                aria-describedby="feedback-description"
                onClose={handleClose}
                onClick={handleBackdropClick}
            >
                <div className="modal-content glass-card">
                    <button type="button" className="close-btn" onClick={closeDialog} aria-label={labels.dialogClose}>
                        <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                    </button>

                    <div className="feedback-dialog__header">
                        <div className="feedback-dialog__icon" aria-hidden="true">
                            <i className="fa-solid fa-paper-plane"></i>
                        </div>
                        <h2 id="feedback-title">{labels.dialogTitle}</h2>
                        <p id="feedback-description">{labels.dialogSub}</p>
                    </div>

                    <form id="feedbackForm" onSubmit={handleSubmit}>
                        <div className="form-field">
                            <label htmlFor="feedback-name">{labels.formName}</label>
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
                            <label htmlFor="feedback-email">{labels.formEmail}</label>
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
                            <label htmlFor="feedback-message">{labels.formMessage}</label>
                            <textarea
                                id="feedback-message"
                                rows="4"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                required
                            />
                        </div>
                        <button type="submit" className="submit-btn" disabled={isSending} aria-disabled={isSending}>
                            {isSending ? labels.formSending : labels.formSend}
                        </button>
                    </form>

                    <p className={`form-status form-status--${status}`} role="status" aria-live="polite">
                        {status === "sending" && labels.formSending}
                        {status === "sent" && labels.formSent}
                        {status === "failed" && labels.formFailed}
                    </p>
                </div>
            </dialog>
        </>
    );
}
