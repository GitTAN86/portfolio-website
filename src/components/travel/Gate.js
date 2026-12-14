"use client";

import { useState } from "react";
import { journeyLabels } from "@/lib/journey/labels";
import { gateFor } from "@/lib/travel/toTravelWorld";
import { sendFeedback } from "@/lib/sendFeedback";
import BoardingPasses from "@/components/journey/BoardingPasses";
import Backdrop from "./Backdrop";

const DESKS = {
  linkedin: { icon: "fa-brands fa-linkedin", label: "deskLinkedin", external: true },
  email: { icon: "fa-regular fa-envelope", label: "deskEmail", external: false },
  whatsapp: { icon: "fa-brands fa-whatsapp", label: "deskWhatsapp", external: true },
};

// The postcard: the message form, inline, sent the same way as the dialog.
function GatePostcard({ labels }) {
  const [status, setStatus] = useState("idle"); // idle | sending | sent | failed
  const [fields, setFields] = useState({ name: "", email: "", message: "" });
  const update = (key) => (event) => setFields((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setStatus("sending");
    try {
      await sendFeedback(fields);
      setStatus("sent");
      setFields({ name: "", email: "", message: "" });
    } catch (error) {
      console.error(error);
      setStatus("failed");
    }
  };

  const sending = status === "sending";
  return (
    <div className="gate__postcard">
      <div className="gate__postcard-body">
        <h3 id="postcard-title">{labels.postcard}</h3>
        <form onSubmit={submit} aria-labelledby="postcard-title">
          <label className="gate__field">
            <span>{labels.formName}</span>
            <input type="text" autoComplete="name" value={fields.name} onChange={update("name")} required />
          </label>
          <label className="gate__field">
            <span>{labels.formEmail}</span>
            <input type="email" autoComplete="email" value={fields.email} onChange={update("email")} required />
          </label>
          <label className="gate__field">
            <span>{labels.formMessage}</span>
            <textarea rows="3" value={fields.message} onChange={update("message")} required />
          </label>
          <button type="submit" className="gate__send" disabled={sending} aria-disabled={sending}>
            <i className="fa-regular fa-paper-plane" aria-hidden="true"></i>
            {sending ? labels.formSending : labels.formSend}
          </button>
        </form>
        <p className={`gate__status gate__status--${status}`} role="status" aria-live="polite">
          {status === "sent" && labels.formSent}
          {status === "failed" && labels.formFailed}
        </p>
      </div>
      <span className="gate__postcard-stamp" aria-hidden="true">
        <i className="fa-solid fa-earth-europe"></i>
      </span>
    </div>
  );
}

/**
 * Contact as the departure gate: the gate sign, the last Journey stop's
 * title, check-in desks for LinkedIn, email and WhatsApp, the CVs as
 * boarding passes and the postcard.
 */
export default function Gate({ data, locale }) {
  const labels = journeyLabels(locale);
  const gate = gateFor(data, locale);

  return (
    <section id="contact" className="gate" aria-labelledby="gate-title">
      <Backdrop name="gate" />
      <div className="gate__intro">
        <p className="gate__sign">
          <strong>
            {labels.gate} {gate.number}
          </strong>
          <span>{labels.boarding}</span>
        </p>
        <h2 id="gate-title" {...(gate.headline && gate.headlineLang !== locale ? { lang: gate.headlineLang, dir: "ltr" } : {})}>
          {gate.headline || labels.contact}
        </h2>
        <p className="gate__lead">
          {labels.gateLead}
          {gate.replyTime && ` ${gate.replyTime}`}
        </p>
        {gate.desks.length > 0 && (
          <ul className="gate__desks" aria-label={labels.desks}>
            {gate.desks.map((desk) => {
              const look = DESKS[desk.kind];
              return (
                <li key={desk.kind}>
                  <a
                    className="gate__desk"
                    href={desk.href}
                    {...(look.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    <i className={look.icon} aria-hidden="true"></i>
                    {labels[look.label]}
                    {look.external && <span className="visually-hidden"> ({labels.opensNewTab})</span>}
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="gate__documents">
        <BoardingPasses
          passes={gate.passes}
          cvUrl={gate.cvUrl}
          locale={locale}
          labels={labels}
          name={gate.passenger}
          from={gate.from}
          to={gate.to}
        />
        <GatePostcard labels={labels} />
      </div>
    </section>
  );
}
