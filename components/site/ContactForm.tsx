"use client";

import { useState } from "react";

// The contact form posts to the site's own Worker, which stores the message in
// D1 and answers with whether it was stored.
export default function ContactForm() {
  const [status, setStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSending(true);
    setStatus(null);
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
        }),
      });
      const body = (await response.json().catch(() => null)) as { sent?: boolean; error?: string } | null;
      if (response.ok && body?.sent) {
        setStatus("Thank you — your message is stored and will be read. We answer within a couple of days.");
        form.reset();
      } else if (body?.error) {
        setStatus(body.error);
      } else {
        setStatus("The message could not be stored right now. Please try again in a moment.");
      }
    } catch {
      setStatus("The message could not be sent. Please check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form data-shipsite-contact data-capability="contact-form" className="contact-form" onSubmit={(event) => void submit(event)}>
      <div className="field">
        <label htmlFor="contact-email">Your email</label>
        <input id="contact-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
      </div>
      <div className="field">
        <label htmlFor="contact-message">Message</label>
        <textarea id="contact-message" name="message" rows={6} required placeholder="Tell us what happened, and include the calendar link if you have one." />
      </div>
      <div className="capability-actions">
        <button type="submit" className="btn btn-primary" disabled={sending} aria-busy={sending}>
          {sending ? "Sending…" : "Send message"}
        </button>
      </div>
      <p data-shipsite-status role="status" aria-live="polite" className="contact-status">
        {status ?? ""}
      </p>
    </form>
  );
}
