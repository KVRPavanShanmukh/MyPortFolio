import { PORTFOLIO } from "../data/portfolio";
import { useGameStore } from "../state/useGameStore";
import { ContactFormBlock } from "../ui/LandingOverlay";
import { assetUrl } from "../utils/assetUrl";
import { isWebGLAvailable } from "../utils/webgl";
import "./quickview.css";

export function QuickView() {
  const enterWorld = useGameStore((s) => s.enterWorld);
  const playMode = useGameStore((s) => s.playMode);
  const webglOk = isWebGLAvailable();

  return (
    <div className="qv-page">
      <header className="qv-nav">
        <a href="#qv-top" className="qv-logo">
          {PORTFOLIO.brandLogo.first}
          <span>{PORTFOLIO.brandLogo.last}</span>
        </a>
        <nav aria-label="Quick View navigation">
          <a href="#qv-about">About</a>
          <a href="#qv-skills">Skills</a>
          <a href="#qv-projects">Projects</a>
          <a href="#qv-experience">Experience</a>
          <a href="#qv-credentials">Credentials</a>
          <a href="#qv-contact">Contact</a>
          {webglOk && (
            <button type="button" className="qv-world-btn" onClick={() => enterWorld(playMode)}>
              Explore 3D World
            </button>
          )}
        </nav>
      </header>

      <main id="qv-top" className="qv-main">
        {!webglOk && (
          <div className="qv-webgl-note" role="status">
            Showing Quick View because WebGL is disabled or unavailable on this device.
          </div>
        )}

        <section className="qv-hero">
          <div className="qv-hero-copy">
            <span className="qv-badge">{PORTFOLIO.badge}</span>
            <h1>{PORTFOLIO.headline}</h1>
            <p>{PORTFOLIO.bio}</p>
            <div className="qv-actions">
              <a href="#qv-projects" className="qv-btn primary">
                View Projects
              </a>
              <a
                href={assetUrl(PORTFOLIO.resumePdf)}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="qv-btn secondary"
              >
                Download Resume
              </a>
              {webglOk && (
                <button type="button" className="qv-btn outline" onClick={() => enterWorld(playMode)}>
                  Launch 3D RPG World
                </button>
              )}
            </div>
          </div>
          <div className="qv-portrait-wrap">
            <img src={assetUrl(PORTFOLIO.portrait)} alt={PORTFOLIO.fullName} className="qv-portrait" />
          </div>
        </section>

        <section className="qv-stats" aria-label="Key numbers">
          {PORTFOLIO.stats.map((st) => (
            <div key={st.label} className="qv-stat-card">
              <strong>{st.value}</strong>
              <span>{st.label}</span>
            </div>
          ))}
        </section>

        <section id="qv-about" className="qv-section qv-split">
          <div>
            <p className="qv-label">{PORTFOLIO.about.label}</p>
            <h2>{PORTFOLIO.about.heading}</h2>
            <p className="qv-body">{PORTFOLIO.about.text}</p>
          </div>
          <dl className="qv-details-card">
            {PORTFOLIO.about.details.map((d) => (
              <div key={d.label} className="qv-detail-row">
                <dt>{d.label}</dt>
                <dd>{d.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="qv-skills" className="qv-section">
          <p className="qv-label">Tech Stack</p>
          <h2>Tools I use to ship reliable products.</h2>
          <div className="qv-skills-grid">
            {PORTFOLIO.skillClusters.map((cluster) => (
              <div key={cluster.id} className="qv-skill-cluster">
                <h3>
                  <span style={{ background: cluster.color }} aria-hidden="true" />
                  {cluster.title}
                </h3>
                <ul>
                  {cluster.skills.map((skill) => {
                    const linked = PORTFOLIO.projects.filter((p) => skill.relatedProjectIds.includes(p.id));
                    return (
                      <li key={skill.id} className="qv-skill-item">
                        <strong>{skill.name}</strong>
                        {linked.length > 0 ? (
                          <span className="qv-skill-links">
                            Used in:{" "}
                            {linked.map((p, i) => (
                              <span key={p.id}>
                                <a href={`#proj-${p.id}`}>{p.shortTitle}</a>
                                {i < linked.length - 1 ? ", " : ""}
                              </span>
                            ))}
                          </span>
                        ) : (
                          <span className="qv-skill-note">{skill.supportNote}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id="qv-projects" className="qv-section">
          <p className="qv-label">Selected Projects</p>
          <h2>Projects designed to prove execution.</h2>
          <div className="qv-projects-grid">
            {PORTFOLIO.projects.map((p) => (
              <article key={p.id} id={`proj-${p.id}`} className={`qv-project-card ${p.featured ? "featured" : ""}`}>
                <span className="qv-proj-num">{p.number}</span>
                <h3>{p.title}</h3>
                <p>{p.description}</p>
                <div className="qv-tags">
                  {p.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <div className="qv-proj-links">
                  <a href={p.githubUrl} target="_blank" rel="noopener noreferrer">
                    View Code &rarr;
                  </a>
                  {p.liveUrl && (
                    <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="demo">
                      {p.liveLabel ?? "Live Demo"} &rarr;
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="qv-experience" className="qv-section qv-split">
          <div>
            <p className="qv-label">Experience</p>
            <h2>Professional Internships</h2>
            <div className="qv-timeline">
              {[...PORTFOLIO.experiences].reverse().map((exp) => (
                <div key={exp.id} className="qv-timeline-card">
                  <span>{exp.period}</span>
                  <h3>{exp.role}</h3>
                  <p>{exp.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="qv-label">Education</p>
            <h2>Academic Pathway</h2>
            <div className="qv-timeline">
              {[...PORTFOLIO.education].reverse().map((edu) => (
                <div key={edu.id} className="qv-timeline-card">
                  <span>{edu.period}</span>
                  <div className="qv-inst-head">
                    <img src={assetUrl(edu.logo)} alt={`${edu.institution} logo`} width={40} height={40} />
                    <h3>{edu.institution}</h3>
                  </div>
                  <p>{edu.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="qv-credentials" className="qv-section qv-split">
          <div>
            <p className="qv-label">Credentials</p>
            <h2>Certifications &amp; Achievements</h2>
            <div className="qv-timeline">
              {PORTFOLIO.credentials.map((cred) => (
                <div key={cred.id} className="qv-timeline-card">
                  <span>{cred.badge}</span>
                  <div className="qv-inst-head">
                    <img src={assetUrl(cred.logo)} alt={cred.title} width={44} height={44} />
                    <h3>{cred.title}</h3>
                  </div>
                  <p>
                    {cred.description} {cred.quote && <strong>{cred.quote}</strong>}
                  </p>
                  {cred.verifyUrl && (
                    <a href={cred.verifyUrl} target="_blank" rel="noopener noreferrer" className="qv-verify">
                      Verify &rarr;
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="qv-label">Profiles &amp; Socials</p>
            <h2>Social Presence</h2>
            <div className="qv-profiles-grid">
              {PORTFOLIO.profiles.map((prof) => (
                <a key={prof.id} href={prof.url} target="_blank" rel="noopener noreferrer" className="qv-profile-card">
                  <strong style={{ color: prof.color }}>{prof.platform}</strong>
                  <span>Username: {prof.username}</span>
                  <small>View Profile &rarr;</small>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section id="qv-contact" className="qv-section qv-split">
          <div>
            <p className="qv-label">Get In Touch</p>
            <h2>{PORTFOLIO.contact.heading}</h2>
            <p className="qv-body">{PORTFOLIO.contact.subtitle}</p>
            <div className="qv-contact-cards">
              <div className="qv-timeline-card">
                <span>Email</span>
                <p>
                  <a href={`mailto:${PORTFOLIO.contact.email}`}>{PORTFOLIO.contact.email}</a>
                </p>
              </div>
              <div className="qv-timeline-card">
                <span>Location</span>
                <p>{PORTFOLIO.contact.location}</p>
              </div>
            </div>
          </div>
          <div className="qv-form-box">
            <ContactFormBlock />
          </div>
        </section>
      </main>

      <footer className="qv-footer">
        <p>{PORTFOLIO.footer}</p>
      </footer>
    </div>
  );
}
