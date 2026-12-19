import { useState, useEffect, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Github,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";

import { usePortfolio } from "@/context/PortfolioContext";
import { CONTACT_DATA, PERSONAL_INFO } from "@/data/profile";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";

type FormState = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

const EMPTY: FormState = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || "service_njyc3k2";
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || "template_il42ptj";
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || "-7KHeknrjHN-f2QH5";

function buildMessage(form: FormState) {
  const subject = form.subject.trim() || "Portfolio enquiry";
  const name = form.name.trim();
  const email = form.email.trim();
  const message = form.message.trim();

  return `Hello Gopal,

Name: ${name}
Email: ${email}
Subject: ${subject}

${message}`;
}

const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none disabled:opacity-60 disabled:cursor-not-allowed";

export function Contact() {
  const { data } = usePortfolio();
  const info = data?.personalInfo || PERSONAL_INFO;
  const contact = data?.contactData || CONTACT_DATA;

  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // 60-second cooldown timer after successful submission
  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  const update = (key: keyof FormState) => (event: { target: { value: string } }) => {
    setForm((prev) => ({
      ...prev,
      [key]: event.target.value,
    }));

    // Clear messages when user starts editing again
    if (error) setError("");
    if (success) setSuccess("");
  };

  const validate = (mode: "email" | "whatsapp") => {
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedMessage = form.message.trim();

    if (!trimmedName) {
      setError("Please enter your name.");
      setSuccess("");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (mode === "email") {
      if (!trimmedEmail) {
        setError("Please enter your email address.");
        setSuccess("");
        return false;
      }
      if (!emailRegex.test(trimmedEmail)) {
        setError("Please enter a valid email address.");
        setSuccess("");
        return false;
      }
    } else if (trimmedEmail && !emailRegex.test(trimmedEmail)) {
      setError("Please enter a valid email address, or leave it blank for WhatsApp.");
      setSuccess("");
      return false;
    }

    if (!trimmedMessage) {
      setError("Please enter a message.");
      setSuccess("");
      return false;
    }

    return true;
  };

  // -----------------------------
  // WhatsApp
  // -----------------------------
  const handleWhatsApp = (event?: FormEvent) => {
    if (event) event.preventDefault();

    if (!validate("whatsapp")) return;

    const text = encodeURIComponent(buildMessage(form));

    window.open(
      `https://wa.me/${info.whatsapp || "916388354988"}?text=${text}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  // -----------------------------
  // EmailJS
  // -----------------------------
  const handleEmail = async (event?: FormEvent) => {
    if (event) event.preventDefault();

    if (cooldown > 0) {
      setError(`Please wait ${cooldown} seconds before sending another message.`);
      return;
    }

    if (!validate("email")) return;

    setSending(true);

    try {
      const { default: emailjs } = await import("@emailjs/browser");
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          name: form.name.trim(),
          from_name: form.name.trim(),
          user_name: form.name.trim(),
          email: form.email.trim(),
          from_email: form.email.trim(),
          user_email: form.email.trim(),
          reply_to: form.email.trim(),
          to_name: "Gopal Maddheshiya",
          subject: form.subject.trim() || `Portfolio enquiry from ${form.name.trim()}`,
          message: form.message.trim(),
        },
        {
          publicKey: EMAILJS_PUBLIC_KEY,
        },
      );

      setForm(EMPTY);
      setSuccess("Your message has been sent successfully! I'll get back to you soon.");
      setCooldown(60); // 60-second cooldown to prevent spamming
    } catch (err) {
      console.error("EmailJS error:", err);

      setError(
        "Unable to send your message via email right now. Please try WhatsApp or email directly.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <Section id="contact">
      <SectionHeading
        eyebrow={contact.eyebrow || "Contact"}
        title={contact.title || "Let's connect & build something impactful."}
        description={
          contact.description ||
          "Have an internship opportunity, project idea, or simply want to connect? Send me a message."
        }
      />

      <div className="mt-8 sm:mt-10 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Contact Form */}
        <Reveal>
          <form
            onSubmit={handleEmail}
            noValidate
            className="rounded-xl border border-border bg-card p-4 sm:p-6 md:p-8"
          >
            <div className="grid gap-4 sm:gap-5 sm:grid-cols-2">
              {/* Name */}
              <div>
                <label htmlFor="name" className="text-xs sm:text-sm font-medium text-foreground">
                  Name <span className="text-primary">*</span>
                </label>

                <input
                  id="name"
                  name="name"
                  required
                  disabled={sending}
                  autoComplete="name"
                  value={form.name}
                  onChange={update("name")}
                  placeholder="Your name"
                  className={`mt-1.5 sm:mt-2 ${inputClass}`}
                />
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="text-xs sm:text-sm font-medium text-foreground">
                  Email <span className="text-primary">*</span>
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  disabled={sending}
                  autoComplete="email"
                  value={form.email}
                  onChange={update("email")}
                  placeholder="you@company.com"
                  className={`mt-1.5 sm:mt-2 ${inputClass}`}
                />
              </div>
            </div>

            {/* Subject */}
            <div className="mt-4 sm:mt-5">
              <label htmlFor="subject" className="text-xs sm:text-sm font-medium text-foreground">
                Subject
              </label>

              <input
                id="subject"
                name="subject"
                disabled={sending}
                value={form.subject}
                onChange={update("subject")}
                placeholder="Internship opportunity / Project inquiry"
                className={`mt-1.5 sm:mt-2 ${inputClass}`}
              />
            </div>

            {/* Message */}
            <div className="mt-4 sm:mt-5">
              <label htmlFor="message" className="text-xs sm:text-sm font-medium text-foreground">
                Message <span className="text-primary">*</span>
              </label>

              <textarea
                id="message"
                name="message"
                required
                disabled={sending}
                rows={5}
                value={form.message}
                onChange={update("message")}
                placeholder="Tell me a bit about the role or project."
                className={`mt-1.5 sm:mt-2 resize-y ${inputClass}`}
              />
            </div>

            {/* Success message */}
            {success ? (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs sm:text-sm text-primary"
              >
                <CheckCircle2 className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{success}</span>
              </div>
            ) : null}

            {/* Error message */}
            {error ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs sm:text-sm text-destructive"
              >
                <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            {/* Buttons */}
            <div className="mt-5 sm:mt-6 flex flex-col gap-3 sm:flex-row">
              {/* Primary CTA: Email */}
              <button
                type="submit"
                disabled={sending || cooldown > 0}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-xs sm:text-sm font-medium text-primary-foreground transition-[opacity,transform] hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 shadow-soft cursor-pointer"
              >
                {sending ? (
                  <>
                    <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
                    <span>Sending...</span>
                  </>
                ) : cooldown > 0 ? (
                  <>
                    <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                    <span>Sent! Wait ({cooldown}s)</span>
                  </>
                ) : (
                  <>
                    <Mail className="size-4 shrink-0" aria-hidden="true" />
                    <span>Send via Email</span>
                  </>
                )}
              </button>

              {/* Secondary CTA: WhatsApp */}
              <button
                type="button"
                onClick={() => handleWhatsApp()}
                disabled={sending}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-border-strong bg-secondary/60 px-5 py-3 text-xs sm:text-sm font-medium transition-[background-color,transform] hover:bg-secondary active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                <MessageCircle className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Send via WhatsApp</span>
              </button>
            </div>

            <p className="mt-3 text-[11px] sm:text-xs text-muted-foreground">
              Email delivers directly to my inbox. WhatsApp opens in a new tab with your name and
              message.
            </p>
          </form>
        </Reveal>

        {/* Direct Contact (Open Canvas Column beside boxed form) */}
        <Reveal delay={80} className="py-1 lg:pl-4 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-lg sm:text-xl font-semibold text-foreground">
              {contact.directHeading || "Direct contact"}
            </h3>

            <ul className="mt-5 sm:mt-6 space-y-3.5 text-xs sm:text-sm">
              {/* Email */}
              <li>
                <a
                  className="group inline-flex items-center gap-3 text-muted-foreground transition-colors hover:text-foreground hover:underline underline-offset-4 break-all"
                  href={`mailto:${info.email}`}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105">
                    <Mail className="size-4" aria-hidden="true" />
                  </span>
                  <span>{info.email}</span>
                </a>
              </li>

              {/* WhatsApp / Phone */}
              <li>
                <a
                  className="group inline-flex items-center gap-3 text-muted-foreground transition-colors hover:text-foreground hover:underline underline-offset-4"
                  href={`https://wa.me/${info.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105">
                    <Phone className="size-4" aria-hidden="true" />
                  </span>
                  <span>{info.phone}</span>
                </a>
              </li>

              {/* Location */}
              <li className="inline-flex items-center gap-3 text-muted-foreground">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MapPin className="size-4" aria-hidden="true" />
                </span>
                <span>{info.location}</span>
              </li>
            </ul>

            {/* Trust & Credibility Signals (Clean Top Hairline, Zero Nested Box) */}
            <div className="mt-7 pt-5 border-t border-border/65 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="flex size-2 rounded-full bg-primary" aria-hidden="true" />
                <span className="font-mono text-xs font-semibold text-foreground">
                  {contact.availabilityTitle || "Open for Internship & Full-Time Roles"}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">
                {contact.availabilitySubtitle ||
                  "B.Tech CSE at SRMU · Verified DSA & Full-Stack track record · Typical response within 24 hours."}
              </p>
            </div>
          </div>

          {/* Open Borderless Social Links */}
          <div className="mt-7 sm:mt-8 flex items-center gap-2">
            <a
              href={info.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit Gopal's GitHub profile"
              className="flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary/80 hover:text-primary"
            >
              <Github className="size-4.5 shrink-0" aria-hidden="true" />
            </a>

            <a
              href={info.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit Gopal's LinkedIn profile"
              className="flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary/80 hover:text-primary"
            >
              <Linkedin className="size-4.5 shrink-0" aria-hidden="true" />
            </a>

            <a
              href={info.leetcode}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit Gopal's LeetCode profile"
              className="flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary/80 hover:text-primary"
            >
              <Code2 className="size-4.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
