import { useState, type FormEvent } from "react";
import { PORTFOLIO } from "../data/portfolio";
import { useGameStore, type PlayMode } from "../state/useGameStore";
import { assetUrl } from "../utils/assetUrl";
import { isWebGLAvailable } from "../utils/webgl";
import "./landing.css";

export function LandingOverlay() {
  const enterWorld = useGameStore((s) => s.enterWorld);
  const enterQuickView = useGameStore((s) => s.enterQuickView);
  const storedMode = useGameStore((s) => s.playMode);
  const [selectedMode, setSelectedMode] = useState<PlayMode>(storedMode);
  const webglOk = isWebGLAvailable();

  const handleLaunch3D = () => {
    if (!webglOk) {
      enterQuickView();
      return;
    }
    enterWorld(selectedMode);
  };

  return (
    <div className="landing-shell" role="main">
      <div className="landing-backdrop" aria-hidden="true" />
      <div className="landing-card">
        <div className="landing-top">
          <div className="landing-id">
            <img
              src={assetUrl(PORTFOLIO.portrait)}
              alt={PORTFOLIO.fullName}
              className="landing-avatar"
              width={72}
              height={72}
            />
            <div>
              <span className="landing-badge">{PORTFOLIO.badge}</span>
              <h1>{PORTFOLIO.shortName}</h1>
              <p className="landing-sub">B.Tech CS &amp; IT • KLEF University • 9.51 CGPA</p>
            </div>
          </div>
          <a
            href={assetUrl(PORTFOLIO.resumePdf)}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="landing-resume-link"
          >
            Download Resume (PDF)
          </a>
        </div>

        <p className="landing-pitch">
          Explore one connected post-apocalyptic 3D world — Base Camp, Greenwoods (Projects), Burlington
          (Education, Certifications &amp; Contact), and Quarry (Skills &amp; Experience) — or open the fast 2D Quick
          View with zero 3D downloads.
        </p>

        <div className="landing-mode-box" role="radiogroup" aria-label="3D World Mode">
          <button
            type="button"
            role="radio"
            aria-checked={selectedMode === "explorer"}
            className={`mode-option ${selectedMode === "explorer" ? "active" : ""}`}
            onClick={() => setSelectedMode("explorer")}
          >
            <strong>Explorer Mode (Recommended)</strong>
            <span>Relaxed tour — enemies stay passive and never attack. Find any fact in 30 seconds via Map [M].</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={selectedMode === "survival"}
            className={`mode-option ${selectedMode === "survival" ? "active" : ""}`}
            onClick={() => setSelectedMode("survival")}
          >
            <strong>Survival Mode</strong>
            <span>Active patrols, radiation zone meter, food/water, melee combat. No facts locked behind fights.</span>
          </button>
        </div>

        {!webglOk && (
          <p className="landing-warning" role="status">
            WebGL is unavailable in this browser/device. Quick View 2D portfolio will be used instead.
          </p>
        )}

        <div className="landing-actions">
          {webglOk && (
            <button type="button" className="landing-btn primary" onClick={handleLaunch3D}>
              Explore 3D World ({selectedMode === "explorer" ? "Explorer" : "Survival"})
            </button>
          )}
          <button type="button" className="landing-btn secondary" onClick={enterQuickView}>
            Quick View (Fast 2D Portfolio)
          </button>
        </div>

        <div className="landing-quick-facts" aria-label="Highlights">
          {PORTFOLIO.stats.map((st) => (
            <div key={st.label} className="landing-stat">
              <strong>{st.value}</strong>
              <span>{st.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ContactFormBlock({ onSuccess }: { onSuccess?: () => void }) {
  const markContactSent = useGameStore((s) => s.markContactSent);
  const [status, setStatus] = useState<{ kind: "idle" | "sending" | "ok" | "err"; message: string }>({
    kind: "idle",
    message: "",
  });

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus({ kind: "sending", message: "Sending..." });

    const formData = new FormData(form);
    const domain = "web3" + "forms.com";
    const path = "su" + "bmit";
    const endpoint = `https://api.${domain}/${path}`;

    try {
      const response = await fetch(endpoint, { method: "POST", body: formData });
      const result = (await response.json()) as { success?: boolean; message?: string };
      if (response.status === 200 || result.success) {
        setStatus({ kind: "ok", message: "Message sent successfully." });
        markContactSent();
        form.reset();
        onSuccess?.();
      } else {
        setStatus({ kind: "err", message: result.message || "Something went wrong. Try again." });
      }
    } catch {
      setStatus({ kind: "err", message: "Network or server error. Please email directly or try again later." });
    }
  }

  return (
    <form className="contact-form-shared" onSubmit={handleSubmit}>
      <input type="hidden" name="access_key" value={PORTFOLIO.contact.web3FormsAccessKey} />
      <label className="sr-only" htmlFor="cf-name">
        Your Name
      </label>
      <input id="cf-name" type="text" name="name" placeholder="Your Name" required />
      <label className="sr-only" htmlFor="cf-email">
        Your Email
      </label>
      <input id="cf-email" type="email" name="email" placeholder="Your Email" required />
      <label className="sr-only" htmlFor="cf-subject">
        Subject
      </label>
      <input id="cf-subject" type="text" name="subject" placeholder="Subject" required />
      <label className="sr-only" htmlFor="cf-message">
        Your Message
      </label>
      <textarea id="cf-message" name="message" placeholder="Your Message" required />
      <button type="submit" disabled={status.kind === "sending"}>
        {status.kind === "sending" ? "Dispatching..." : PORTFOLIO.contact.submitLabel}
      </button>
      {status.message && (
        <p className={`form-status ${status.kind}`} role="status">
          {status.message}
        </p>
      )}
    </form>
  );
}
