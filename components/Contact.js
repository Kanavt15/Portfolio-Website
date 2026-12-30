"use client";

import { useEffect, useState } from "react";
import { profile } from "@/lib/data";
import { wear } from "@/lib/looks";
import { stage } from "@/lib/stage";
import { Tab, Window } from "./Section";

export default function Contact() {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const apply = () => stage.cloud && (stage.cloud.words = text);
    apply();
    return stage.onFrame(apply);
  }, [text]);

  function send(e) {
    e.preventDefault();
    const body = text.trim();
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent("Hello from your site")}&body=${encodeURIComponent(body)}`;
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  }

  return (
    <section id="contact" className="contact" {...wear("contact")} aria-labelledby="contact-title">
      <Tab name="Contact" />
      <Window />
      <div className="contact-body sheet">
        <div>
          <h2 id="contact-title">Write to me</h2>
          <p>I’m open to internships and full-time roles, and I graduate in 2027. Type a message and watch it take shape, then send it.</p>
        </div>
        <form onSubmit={send}>
          <label htmlFor="message">Your message</label>
          <div className="contact-field">
            <input id="message" value={text} maxLength={60} autoComplete="off" placeholder="Say hello" onChange={(e) => setText(e.target.value)} />
            <button className="button">Send as email</button>
          </div>
        </form>
        <ul className="contact-links">
          <li>
            <button onClick={copy} aria-live="polite">
              {copied ? "Email address copied" : profile.email}
            </button>
          </li>
          <li>
            <a href={`tel:${profile.phone}`}>{profile.phoneLabel}</a>
          </li>
          <li>
            <a href={profile.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </li>
          <li>
            <a href={profile.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </li>
          <li>
            <a href={profile.resume} target="_blank" rel="noreferrer">
              Résumé
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
