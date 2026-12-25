import { useEffect } from "react";
import { PORTFOLIO } from "../data/portfolio";
import { FAST_TRAVEL_POINTS, LORE_NOTES, OUTFIT_META, type OutfitId } from "../data/worldLayout";
import { useGameStore } from "../state/useGameStore";
import { assetUrl } from "../utils/assetUrl";
import { ContactFormBlock } from "./LandingOverlay";
import "./modals.css";

export function Modals() {
  const activePanel = useGameStore((s) => s.activePanel);
  const closePanel = useGameStore((s) => s.closePanel);
  const requestTeleport = useGameStore((s) => s.requestTeleport);
  const setWaypoint = useGameStore((s) => s.setWaypoint);
  const playerPos = useGameStore((s) => s.playerPos);
  const outfit = useGameStore((s) => s.outfit);
  const setOutfit = useGameStore((s) => s.setOutfit);
  const autoOutfit = useGameStore((s) => s.autoOutfit);
  const setAutoOutfit = useGameStore((s) => s.setAutoOutfit);
  const playMode = useGameStore((s) => s.playMode);
  const setPlayMode = useGameStore((s) => s.setPlayMode);
  const quality = useGameStore((s) => s.quality);
  const setQuality = useGameStore((s) => s.setQuality);
  const enterQuickView = useGameStore((s) => s.enterQuickView);
  const discoveredProjects = useGameStore((s) => s.discoveredProjects);
  const minedSkills = useGameStore((s) => s.minedSkills);
  const collectedLore = useGameStore((s) => s.collectedLore);
  const visitedRegions = useGameStore((s) => s.visitedRegions);
  const markSkillMined = useGameStore((s) => s.markSkillMined);
  const markCredentialInspected = useGameStore((s) => s.markCredentialInspected);
  const markClassroomVisited = useGameStore((s) => s.markClassroomVisited);
  const markStationVisited = useGameStore((s) => s.markStationVisited);
  const resetProgress = useGameStore((s) => s.resetProgress);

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
        <button type="button" className="modal-close" onClick={closePanel} aria-label="Close modal">
          ✕ [Esc]
        </button>

        {activePanel.type === "about" && (
          <div className="modal-body">
            <div className="modal-about-head">
              <img src={assetUrl(PORTFOLIO.portrait)} alt={PORTFOLIO.fullName} className="modal-portrait" />
              <div>
                <span className="modal-tag">Quartermaster Briefing • Base Camp</span>
                <h2>{PORTFOLIO.fullName}</h2>
                <p className="modal-muted">{PORTFOLIO.badge}</p>
                <div className="modal-actions-row">
                  <a
                    href={assetUrl(PORTFOLIO.resumePdf)}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="modal-btn primary"
                  >
                    Download Resume (PDF)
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
              <span className="modal-tag">
                Project {p.number} • {p.landmarkName}
              </span>
              <h2>{p.title}</h2>
              <p className="modal-copy">{p.description}</p>
              <div className="modal-tags">
                {p.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <div className="modal-demo-note">
                <strong>Interactive 3D Demo (Phase 3):</strong> Simplified demo — full in-world simulation for{" "}
                <em>{p.shortTitle}</em> arrives in Phase 3. Use the verified repository and live links below anytime.
              </div>
              <div className="modal-actions-row">
                <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="modal-btn primary">
                  View Code on GitHub &rarr;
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

        {activePanel.type === "skills" && (
          <div className="modal-body">
            <span className="modal-tag">Quarry Ore Clusters • Tech Stack</span>
            <h2>Skills &amp; Supported Project Links</h2>
            <div className="modal-grid-2">
              {PORTFOLIO.skillClusters.map((c) => (
                <div key={c.id} className="modal-mini-box">
                  <h3 style={{ color: c.accentHex }}>{c.title}</h3>
                  <ul className="modal-list">
                    {c.skills.map((s) => {
                      const mined = minedSkills.includes(s.id);
                      const projs = PORTFOLIO.projects.filter((pr) => s.relatedProjectIds.includes(pr.id));
                      return (
                        <li key={s.id}>
                          <div className="skill-row">
                            <strong>{s.name}</strong>
                            <button
                              type="button"
                              className="mini-pill-btn"
                              onClick={() => markSkillMined(s.id)}
                            >
                              {mined ? "Mined ✓" : "Collect"}
                            </button>
                          </div>
                          {projs.length > 0 ? (
                            <small>Used in: {projs.map((pr) => pr.shortTitle).join(", ")}</small>
                          ) : (
                            <small>{s.supportNote}</small>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {activePanel.type === "experience" && (
          <div className="modal-body">
            <span className="modal-tag">Quarry Mine-Cart Stations • Experience</span>
            <h2>Professional Internships</h2>
            <div className="modal-stack">
              {PORTFOLIO.experiences.map((exp) => (
                <div key={exp.id} className="modal-mini-box">
                  <small>
                    Station {exp.stationOrder} • {exp.period}
                  </small>
                  <h3>{exp.role}</h3>
                  <p className="modal-copy">{exp.description}</p>
                  <button type="button" className="mini-pill-btn" onClick={() => markStationVisited(exp.id)}>
                    Log Station Visit
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activePanel.type === "education" && (
          <div className="modal-body">
            <span className="modal-tag">Burlington School • 3 Classrooms</span>
            <h2>Academic Pathway</h2>
            <div className="modal-stack">
              {PORTFOLIO.education.map((edu) => (
                <div key={edu.id} className="modal-mini-box">
                  <small>
                    Classroom {edu.classroomOrder} • {edu.period}
                  </small>
                  <div className="modal-inst">
                    <img src={assetUrl(edu.logo)} alt={edu.institution} width={40} height={40} />
                    <h3>{edu.institution}</h3>
                  </div>
                  <p className="modal-copy">{edu.description}</p>
                  <button type="button" className="mini-pill-btn" onClick={() => markClassroomVisited(edu.id)}>
                    Mark Classroom Visited
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activePanel.type === "credentials" && (
          <div className="modal-body">
            <span className="modal-tag">Burlington Supermarket • Shelves</span>
            <h2>Certifications, Achievements &amp; Research</h2>
            <div className="modal-stack">
              {PORTFOLIO.credentials.map((cred) => (
                <div key={cred.id} className="modal-mini-box">
                  <small>{cred.badge}</small>
                  <div className="modal-inst">
                    <img src={assetUrl(cred.logo)} alt={cred.title} width={44} height={44} />
                    <h3>{cred.title}</h3>
                  </div>
                  <p className="modal-copy">
                    {cred.description} {cred.quote && <strong>{cred.quote}</strong>}
                  </p>
                  <div className="modal-actions-row">
                    {cred.verifyUrl && (
                      <a
                        href={cred.verifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="modal-btn secondary"
                        onClick={() => markCredentialInspected(cred.id)}
                      >
                        Verify Credential &rarr;
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activePanel.type === "profiles" && (
          <div className="modal-body">
            <span className="modal-tag">Burlington Billboards &amp; Bus Shelters</span>
            <h2>Social &amp; Coding Profiles</h2>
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
                  <span>Open Profile &rarr;</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {activePanel.type === "contact" && (
          <div className="modal-body">
            <span className="modal-tag">Burlington Post Office • Dispatch</span>
            <h2>{PORTFOLIO.contact.heading}</h2>
            <p className="modal-copy">
              Email: <a href={`mailto:${PORTFOLIO.contact.email}`}>{PORTFOLIO.contact.email}</a> •{" "}
              {PORTFOLIO.contact.location}
            </p>
            <ContactFormBlock />
          </div>
        )}

        {activePanel.type === "wardrobe" && (
          <div className="modal-body">
            <span className="modal-tag">Base Camp Field Wardrobe</span>
            <h2>Character Outfits</h2>
            <label className="modal-toggle">
              <input type="checkbox" checked={autoOutfit} onChange={(e) => setAutoOutfit(e.target.checked)} />
              <span>Auto-change outfit by region</span>
            </label>
            <div className="modal-grid-2">
              {(Object.keys(OUTFIT_META) as OutfitId[]).map((id) => {
                const o = OUTFIT_META[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className={`modal-mini-box selectable ${outfit === id ? "selected" : ""}`}
                    onClick={() => setOutfit(id)}
                  >
                    <small>Default: {o.regionHint}</small>
                    <strong>{o.name}</strong>
                    <p>{o.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activePanel.type === "map" && (
          <div className="modal-body">
            <span className="modal-tag">Connected World Map &amp; Fast Travel</span>
            <h2>Click Any Landmark to Fast Travel</h2>
            <div className="map-layout">
              <svg className="world-map-svg" viewBox="-275 -345 555 430" aria-label="World Fast Travel Map">
                <rect x="-275" y="-345" width="555" height="430" fill="#13191e" rx="12" />
                <text x="0" y="-315" fill="#94a3b8" fontSize="14" textAnchor="middle">
                  N — GREENWOODS &amp; RADIATION ZONE
                </text>
                <text x="-210" y="-120" fill="#94a3b8" fontSize="13" textAnchor="middle">
                  W — BURLINGTON
                </text>
                <text x="205" y="-120" fill="#94a3b8" fontSize="13" textAnchor="middle">
                  E — QUARRY
                </text>
                <line x1="0" y1="0" x2="0" y2="-235" stroke="#634d39" strokeWidth="8" />
                <line x1="0" y1="0" x2="-245" y2="0" stroke="#475569" strokeWidth="8" />
                <line x1="0" y1="0" x2="235" y2="0" stroke="#92572d" strokeWidth="8" />
                <circle cx="0" cy="0" r="24" fill="#3a4332" stroke="#84cc16" strokeWidth="2" />
                {FAST_TRAVEL_POINTS.map((ft) => (
                  <g
                    key={ft.id}
                    style={{ cursor: "pointer" }}
                    onClick={() => {
                      setWaypoint(ft.id);
                      requestTeleport(ft.position, ft.yaw);
                    }}
                  >
                    <circle cx={ft.position[0]} cy={ft.position[2]} r="7" fill="#facc15" stroke="#000" strokeWidth="2" />
                  </g>
                ))}
                <circle cx={playerPos[0]} cy={playerPos[2]} r="7" fill="#ef4444" stroke="#fff" strokeWidth="2" />
              </svg>
              <div className="map-pins-list">
                {FAST_TRAVEL_POINTS.map((ft) => (
                  <div key={ft.id} className="map-pin-row">
                    <div>
                      <strong>{ft.label}</strong>
                      <small>{ft.region.toUpperCase()}</small>
                    </div>
                    <div className="map-pin-btns">
                      <button type="button" onClick={() => setWaypoint(ft.id)}>
                        Track
                      </button>
                      <button type="button" className="go" onClick={() => requestTeleport(ft.position, ft.yaw)}>
                        Travel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activePanel.type === "inventory" && (
          <div className="modal-body">
            <span className="modal-tag">Backpack &amp; Quest Progress</span>
            <h2>Field Inventory &amp; Lore</h2>
            <div className="modal-grid-2">
              <div className="modal-mini-box">
                <h3>Discovery Progress</h3>
                <p>Regions Visited: {visitedRegions.length}/5</p>
                <p>Projects Discovered: {discoveredProjects.length}/5</p>
                <p>Skills Mined: {minedSkills.length}/12</p>
                <p>Lore Notes: {collectedLore.length}/{LORE_NOTES.length}</p>
              </div>
              <div className="modal-mini-box">
                <h3>Collected Lore</h3>
                {LORE_NOTES.map((n) => (
                  <p key={n.id} style={{ opacity: collectedLore.includes(n.id) ? 1 : 0.45, marginBottom: 6 }}>
                    <strong>{n.title}:</strong> {collectedLore.includes(n.id) ? n.text : "Undiscovered — explore world"}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}

        {activePanel.type === "menu" && (
          <div className="modal-body">
            <span className="modal-tag">System Menu</span>
            <h2>Settings &amp; Shortcuts</h2>
            <div className="modal-stack">
              <div className="modal-mini-box">
                <strong>Game Mode</strong>
                <div className="modal-actions-row">
                  <button
                    type="button"
                    className={`modal-btn ${playMode === "explorer" ? "primary" : "secondary"}`}
                    onClick={() => setPlayMode("explorer")}
                  >
                    Explorer (Passive)
                  </button>
                  <button
                    type="button"
                    className={`modal-btn ${playMode === "survival" ? "primary" : "secondary"}`}
                    onClick={() => setPlayMode("survival")}
                  >
                    Survival
                  </button>
                </div>
              </div>
              <div className="modal-mini-box">
                <strong>Graphics Quality Tier</strong>
                <small>
                  Measured Frame Rate:{" "}
                  {(window as unknown as { __PORTFOLIO_FPS__?: number }).__PORTFOLIO_FPS__ ?? "sampling..."} FPS
                </small>
                <div className="modal-actions-row">
                  {(["high", "medium", "low"] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      className={`modal-btn ${quality === tier ? "primary" : "secondary"}`}
                      onClick={() => setQuality(tier)}
                    >
                      {tier.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
              <div className="modal-actions-row">
                <button type="button" className="modal-btn secondary" onClick={enterQuickView}>
                  Switch to Quick View (2D)
                </button>
                <button
                  type="button"
                  className="modal-btn secondary"
                  onClick={() => requestTeleport([0, 2, 10], 0)}
                >
                  Unstuck / Respawn at Base Camp
                </button>
                <button type="button" className="modal-btn secondary" onClick={resetProgress}>
                  Reset Saved Progress
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
