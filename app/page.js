import Contact from "@/components/Contact";
import Hero from "@/components/Hero";
import Project from "@/components/Project";
import Skills from "@/components/Skills";
import Stage from "@/components/Stage";
import { awards, experience, projects, stations } from "@/lib/data";

const stationOf = (id) => stations.findIndex((s) => s.id === id);

export default function Home() {
  return (
    <>
      <a className="skip" href="#about">
        Skip to content
      </a>
      <Stage />
      <main>
        <Hero />

        <section id="about" className="about" data-fg="light" aria-labelledby="about-title">
          <h2 id="about-title">
            Four of the five projects below give answers or make predictions. Each one shows its working.
          </h2>
          <div className="about-text">
            <p>
              A page number, a cited study, a link back to the original, a probability from each model. I care about
              that part because people should be able to check what software tells them.
            </p>
            <p>
              I’m a final-year Computer Engineering student in Mumbai, taking Honors in AI and machine learning at
              K. J. Somaiya Institute of Technology. My CGPA is 9.07 out of 10, and I graduate in 2027.
            </p>
          </div>
        </section>

        <section aria-labelledby="work-title">
          <h2 id="work-title" className="sr-only">
            Projects
          </h2>
          {projects.map((p) => (
            <Project key={p.id} project={p} station={stationOf(p.id)} />
          ))}
        </section>

        <section aria-labelledby="experience-title">
          <h2 id="experience-title" className="sr-only">
            Experience
          </h2>
          {experience.map((job) => (
            <article key={job.id} id={job.id} className="job" data-fg={job.fg}>
              <div>
                <h3>{job.company}</h3>
                <p className="lead">
                  {job.role}. {job.place}.<br />
                  {job.date}
                </p>
                {job.text.map((t) => (
                  <p key={t}>{t}</p>
                ))}
                <p className="actions">
                  <a className="button" href={job.certificate} target="_blank" rel="noreferrer">
                    View certificate
                  </a>
                </p>
              </div>
            </article>
          ))}
        </section>

        <Skills />

        <section id="awards" className="awards" data-fg="light" aria-labelledby="awards-title">
          <h2 id="awards-title">Prizes and certificates</h2>
          <ul>
            {awards.map((a) => (
              <li key={a.title}>
                <a href={a.url} target="_blank" rel="noreferrer" data-detect="certificate">
                  <strong>{a.title}</strong>
                  <span>{a.detail}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <Contact />
      </main>
    </>
  );
}
