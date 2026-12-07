"use client";

// The contact-form capability surface. One component serves /contact/, / and
// /pricing/: the root form carries data-capability="contact-form" with
// data-operation="send-message", inputs carry their data-tool-input names,
// validation runs in JS (so a missing field answers with the field's own name)
// and the success line says the message was sent. Posts to this site's own
// Worker route, which stores the message in D1.
import { useEffect, useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";
import { beginJob, endJob, installJobFlush, reportPageView, reportTaskError } from "@/lib/analytics";

const strings = uiStringsFor("en");

type Status = { kind: "idle" | "working" | "ok" | "error"; text: string };

export default function ContactForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });

  useEffect(() => {
    reportPageView();
    installJobFlush();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status.kind === "working") return;
    beginJob("send-message");
    const cleanMessage = message.trim();
    if (!cleanMessage) {
      setStatus({ kind: "error", text: strings.contactNeedMessage });
      return;
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setStatus({ kind: "error", text: strings.contactNeedEmail });
      return;
    }
    setStatus({ kind: "working", text: strings.sending });
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, message: cleanMessage, path: window.location.pathname }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus({ kind: "ok", text: strings.contactSent });
      setMessage("");
      endJob("send-message", "success");
    } catch {
      setStatus({ kind: "error", text: strings.contactError });
      endJob("send-message", "error", "contact-send-failed");
      reportTaskError("contact-send-failed");
    }
  };

  const state = status.kind === "working" ? "working" : status.kind === "ok" ? "success" : status.kind === "error" ? "error" : "idle";

  return (
    <form
      className="contact-form-card"
      data-shipsite-contact
      data-capability="contact-form"
      data-operation="send-message"
      data-tool-id="contact-form"
      data-state={state}
      onSubmit={(e) => void submit(e)}
    >
      <div className="field">
        <label htmlFor="contact-email">{strings.contactEmail}</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          data-tool-input="email"
          autoComplete="email"
        />
      </div>
      <div className="field">
        <label htmlFor="contact-message">{strings.contactMessage}</label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          value={message}
          placeholder={strings.contactMessagePlaceholder}
          onChange={(e) => setMessage(e.target.value)}
          data-tool-input="message"
        />
      </div>
      <button type="submit" className="btn btn-primary" data-tool-primary data-jtbd-action="send-message" disabled={status.kind === "working"}>
        {status.kind === "working" ? strings.sending : strings.send}
      </button>
      <p
        className="contact-status"
        data-shipsite-status
        data-tool-output
        data-tool-id="contact-form"
        role="status"
        aria-live="polite"
        data-state={status.kind === "ok" ? "ok" : status.kind === "error" ? "error" : "idle"}
      >
        {status.text}
      </p>
    </form>
  );
}
