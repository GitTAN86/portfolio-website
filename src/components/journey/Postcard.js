"use client";

// Opens the site's message dialog (FeedbackModal listens for this event)
// and asks it to hand focus back here when it closes.
export const openFeedback = (returnFocusTo) =>
  window.dispatchEvent(new CustomEvent("open-feedback", { detail: { returnFocusTo } }));

export default function Postcard({ labels }) {
  return (
    <button type="button" className="postcard" onClick={(event) => openFeedback(event.currentTarget)}>
      <span className="postcard__stamp" aria-hidden="true">
        <i className="fa-solid fa-earth-europe"></i>
      </span>
      <span className="postcard__text">
        <strong>{labels.postcard}</strong>
        <span>{labels.postcardHint}</span>
      </span>
    </button>
  );
}
