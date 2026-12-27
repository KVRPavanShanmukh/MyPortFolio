import { useEffect, useState, type FormEvent } from "react";
import { PORTFOLIO } from "../data/portfolio";
import { AREA_CENTERS, FAST_TRAVEL_POINTS } from "../data/worldLayout";
import { useGameStore } from "../state/useGameStore";
import "./modals.css";

function ContactForm() {
  const [status, setStatus] = useState<{ text: string; color: string } | null>(null);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setSending(true);
    setStatus({ text: "Sending...", color: "#0284c7" });

    const formData = new FormData(form);
    const domain = "web3" + "forms.com";
    const path = "su" + "bmit";
    const endpoint = `https://api.${domain}/${path}`;

    try {
      const response = await fetch(endpoint, { method: "POST", body: formData });
      const result = await response.json();
      if (response.status === 200 || result.success) {
        setStatus({ text: "Message sent successfully.", color: "#059669" });
        form.reset();
      } else {
        setStatus({ text: result.message || "Something went wrong. Try again.", color: "#dc2626" });
      }
    } catch {
      setStatus({ text: "Server error. Please try later.", color: "#dc2626" });
    } finally {
      setSending(false);
    }
  };

  return (
    <form className="modal-contact-form" onSubmit={handleSubmit}>
      <input type="hidden" name="access_key" value={PORTFOLIO.contact.web3FormsAccessKey} />
      <input type="text" name="name" placeholder="Your Name" required />
      <input type="email" name="email" placeholder="Your Email" required />
      <input type="text" name="subject" placeholder="Subject" required />
      <textarea name="message" placeholder="Your Message" required />
      <button type="submit" disabled={sending} className="modal-btn primary">
        {sending ? "Sending..." : PORTFOLIO.contact.submitLabel}
      </button>
      {status && (
        <p className="modal-form-status" style={{ color: status.color }}>
          {status.text}
        </p>
      )}
    </form>
  );
}

function CheckpostCaptcha() {
  const closePanel = useGameStore((s) => s.closePanel);
  const setGreenwoodsGatePassed = useGameStore((s) => s.setGreenwoodsGatePassed);

  const makeCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    return Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  };
  const makeMath = () => {
    const a = 2 + Math.floor(Math.random() * 7);
    const b = 1 + Math.floor(Math.random() * 8);
    return { q: `${a} + ${b}`, ans: String(a + b) };
  };

  const [code, setCode] = useState(makeCode);
  const [math, setMath] = useState(makeMath);
  const [useAlt, setUseAlt] = useState(false);
  const [input, setInput] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const refresh = () => {
    setCode(makeCode());
    setMath(makeMath());
    setInput("");
    setErr(null);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const expected = useAlt ? math.ans : code;
    if (input.trim().toUpperCase() === expected.toUpperCase()) {
      setGreenwoodsGatePassed(true);
      closePanel();
    } else {
      setErr("That didn't match — try again or generate a new code.");
    }
  };

  return (
    <div className="modal-body">
      <span className="modal-tag">Greenwoods Checkpost</span>
      <h2>Open Toll Barrier</h2>
      <p className="modal-copy">
        {useAlt
          ? `Easy alternative — what is ${math.q}?`
          : "Enter the code below to raise the checkpost barrier (in-game gate only):"}
      </p>
      {!useAlt && (
        <div
          style={{
            fontSize: 28,
            fontWeight: 900,
            letterSpacing: 8,
            textAlign: "center",
            padding: "14px 12px",
            margin: "10px 0",
            background: "#0f172a",
            color: "#38bdf8",
            borderRadius: 10,
            userSelect: "none",
          }}
        >
          {code}
        </div>
      )}
      <form onSubmit={submit} className="modal-contact-form">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={useAlt ? "Enter answer" : "Enter code"}
          required
          autoFocus
        />
        {err && <p style={{ color: "#dc2626", fontSize: 13 }}>{err}</p>}
        <div className="modal-actions-row">
          <button type="submit" className="modal-btn primary">
            Open Barrier
          </button>
          <button type="button" className="modal-btn secondary" onClick={refresh}>
            New code
          </button>
          <button type="button" className="modal-btn secondary" onClick={() => { setUseAlt(!useAlt); setInput(""); setErr(null); }}>
            {useAlt ? "Use code" : "Can't read it?"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function Modals() {
  const activePanel = useGameStore((s) => s.activePanel);
  const closePanel = useGameStore((s) => s.closePanel);
  const requestTeleport = useGameStore((s) => s.requestTeleport);
  const playerPos = useGameStore((s) => s.playerPos);

  useEffect(() => {
    if (!activePanel) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activePanel]);

  if (!activePanel) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={closePanel}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={closePanel} aria-label="Close">
          ✕
        </button>

        {activePanel.type === "about" && (
          <div className="modal-body">
            <div className="modal-about-head">
              <img src={"./" + PORTFOLIO.portrait} alt={PORTFOLIO.fullName} className="modal-portrait" />
              <div>
                <span className="modal-tag">About Myself</span>
                <h2>{PORTFOLIO.fullName}</h2>
                <p className="modal-muted">{PORTFOLIO.badge}</p>
                <div className="modal-actions-row">
                  <a
                    href={"./" + PORTFOLIO.resumePdf}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="modal-btn primary"
                  >
                    Download Resume
                  </a>
                </div>
              </div>
            </div>
            <p className="modal-copy">{PORTFOLIO.about.text}</p>
            <div className="modal-grid-2">
              {PORTFOLIO.about.details.map((d) => (
                <div key={d.label} className="modal-mini-box">
                  <small>{d.label}</small>
                  <strong>{d.value}</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {activePanel.type === "project" && (() => {
          const p = PORTFOLIO.projects.find((x) => x.id === activePanel.projectId) ?? PORTFOLIO.projects[0];
          return (
            <div className="modal-body">
              <span className="modal-tag">Project {p.number}</span>
              <h2>{p.title}</h2>
              <p className="modal-copy">{p.description}</p>
              <div className="modal-tags">
                {p.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <div className="modal-actions-row">
                <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="modal-btn primary">
                  View Code &rarr;
                </a>
                {p.liveUrl && (
                  <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="modal-btn secondary">
                    {p.liveLabel ?? "Live Demo"} &rarr;
                  </a>
                )}
              </div>
            </div>
          );
        })()}

        {activePanel.type === "skills" && (() => {
          const cluster =
            PORTFOLIO.skillClusters.find((c) => c.id === activePanel.clusterId) ?? PORTFOLIO.skillClusters[0];
          return (
            <div className="modal-body">
              <span className="modal-tag">{cluster.oreName} Ore Stand</span>
              <h2 style={{ color: cluster.color }}>{cluster.title}</h2>
              <div className="modal-tags" style={{ marginTop: 14 }}>
                {cluster.skills.map((skill) => (
                  <span key={skill} className="skill-pill">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          );
        })()}

        {activePanel.type === "experience" && (() => {
          const list =
            activePanel.expId === "all"
              ? PORTFOLIO.experiences
              : [PORTFOLIO.experiences.find((e) => e.id === activePanel.expId) ?? PORTFOLIO.experiences[0]];
          return (
            <div className="modal-body">
              <span className="modal-tag">Plutonium Ore Stand</span>
              <h2>{activePanel.expId === "all" ? "Internships & Experience" : list[0].company}</h2>
              <div className="modal-stack">
                {list.map((exp) => (
                  <div key={exp.id} className="modal-mini-box">
                    <small>{exp.period}</small>
                    <h3 style={{ margin: "4px 0 2px" }}>{exp.company}</h3>
                    <p className="modal-muted" style={{ fontWeight: 700, marginBottom: 8 }}>
                      {exp.role}
                    </p>
                    <p className="modal-copy">{exp.description}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {activePanel.type === "education" && (
          <div className="modal-body">
            <span className="modal-tag">Education</span>
            <h2>Academic Pathway</h2>
            <div className="modal-stack">
              {PORTFOLIO.education.map((edu) => (
                <div key={edu.id} className="modal-mini-box">
                  <small>{edu.period}</small>
                  <div className="modal-inst">
                    <img
                      src={edu.logo.startsWith("http") ? edu.logo : "./" + edu.logo}
                      alt={edu.institution}
                      width={40}
                      height={40}
                    />
                    <h3>{edu.institution}</h3>
                  </div>
                  <p className="modal-copy">{edu.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activePanel.type === "credentials" && (
          <div className="modal-body">
            <span className="modal-tag">Credentials</span>
            <h2>Certifications &amp; Achievements</h2>
            <div className="modal-stack">
              {PORTFOLIO.credentials.map((cred) => (
                <div key={cred.id} className="modal-mini-box">
                  <small>{cred.badge}</small>
                  <div className="modal-inst">
                    <img
                      src={cred.logo.startsWith("http") ? cred.logo : "./" + cred.logo}
                      alt={cred.title}
                      width={44}
                      height={44}
                    />
                    <h3>{cred.title}</h3>
                  </div>
                  <p className="modal-copy">
                    {cred.description} {cred.quote && <strong>{cred.quote}</strong>}
                  </p>
                  {cred.verifyUrl && (
                    <div className="modal-actions-row">
                      <a href={cred.verifyUrl} target="_blank" rel="noopener noreferrer" className="modal-btn secondary">
                        Verify &rarr;
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activePanel.type === "profiles" && (
          <div className="modal-body">
            <span className="modal-tag">Profiles &amp; Socials</span>
            <h2>Social Presence</h2>
            <div className="modal-grid-2">
              {PORTFOLIO.profiles.map((prof) => (
                <a
                  key={prof.id}
                  href={prof.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="modal-mini-box link-box"
                >
                  <strong>{prof.platform}</strong>
                  <small>Username: {prof.username}</small>
                  <span>View Profile &rarr;</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {activePanel.type === "contact" && (
          <div className="modal-body">
            <span className="modal-tag">Get In Touch</span>
            <h2>{PORTFOLIO.contact.heading}</h2>
            <p className="modal-copy">
              Email:{" "}
              <a href={`mailto:${PORTFOLIO.contact.email}`} className="modal-inline-link">
                {PORTFOLIO.contact.email}
              </a>{" "}
              • {PORTFOLIO.contact.location}
            </p>
            <ContactForm />
          </div>
        )}

        {activePanel.type === "captcha" && <CheckpostCaptcha />}

        {activePanel.type === "map" && (
          <div className="modal-body">
            <span className="modal-tag">World Map</span>
            <h2>Click Any Area to Travel</h2>
            <div className="map-layout">
              <svg className="world-map-svg" viewBox="-95 -105 190 175" aria-label="World Map">
                <rect x="-95" y="-105" width="190" height="175" fill="#ecfdf5" rx="12" stroke="#cbd5e1" />
                <line x1="0" y1="0" x2={AREA_CENTERS.greenwoods[0]} y2={AREA_CENTERS.greenwoods[1]} stroke="#cbd5e1" strokeWidth="5" />
                <line x1="0" y1="0" x2={AREA_CENTERS.quarry[0]} y2={AREA_CENTERS.quarry[1]} stroke="#cbd5e1" strokeWidth="5" />
                <line x1="0" y1="0" x2={AREA_CENTERS.burlington[0]} y2={AREA_CENTERS.burlington[1]} stroke="#cbd5e1" strokeWidth="5" />

                <circle cx={AREA_CENTERS.greenwoods[0]} cy={AREA_CENTERS.greenwoods[1]} r="20" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.5" />
                <circle cx={AREA_CENTERS.quarry[0]} cy={AREA_CENTERS.quarry[1]} r="20" fill="#ffedd5" stroke="#ea580c" strokeWidth="1.5" />
                <circle cx={AREA_CENTERS.burlington[0]} cy={AREA_CENTERS.burlington[1]} r="20" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
                <circle cx="0" cy="0" r="14" fill="#f1f5f9" stroke="#64748b" strokeWidth="1.5" />

                <text x={AREA_CENTERS.greenwoods[0]} y={AREA_CENTERS.greenwoods[1] - 24} fill="#0f172a" fontSize="6.5" fontWeight="800" textAnchor="middle">
                  GREENWOODS
                </text>
                <text x={AREA_CENTERS.quarry[0]} y={AREA_CENTERS.quarry[1] + 28} fill="#0f172a" fontSize="6.5" fontWeight="800" textAnchor="middle">
                  QUARRY
                </text>
                <text x={AREA_CENTERS.burlington[0]} y={AREA_CENTERS.burlington[1] + 28} fill="#0f172a" fontSize="6.5" fontWeight="800" textAnchor="middle">
                  BURLINGTON
                </text>
                <text x="0" y="19" fill="#475569" fontSize="5.5" fontWeight="700" textAnchor="middle">
                  BASE CAMP
                </text>

                {FAST_TRAVEL_POINTS.map((ft) => (
                  <g
                    key={ft.id}
                    style={{ cursor: "pointer" }}
                    onClick={() => requestTeleport(ft.position, ft.yaw)}
                  >
                    <circle cx={ft.position[0]} cy={ft.position[2]} r="4" fill="#2563eb" stroke="#ffffff" strokeWidth="1.2" />
                  </g>
                ))}
                <circle cx={playerPos[0]} cy={playerPos[2]} r="4" fill="#e11d48" stroke="#ffffff" strokeWidth="1.2" />
              </svg>
              <div className="map-pins-list">
                {FAST_TRAVEL_POINTS.map((ft) => (
                  <button
                    key={ft.id}
                    type="button"
                    className="map-pin-row"
                    onClick={() => requestTeleport(ft.position, ft.yaw)}
                  >
                    <div>
                      <strong>{ft.label}</strong>
                      <small>{ft.region.toUpperCase()}</small>
                    </div>
                    <span className="map-go">Travel</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
