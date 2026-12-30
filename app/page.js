import Contact from "@/components/Contact";
import Hero from "@/components/Hero";
import Project from "@/components/Project";
import { Contents, Tab, Window } from "@/components/Section";
import Skills from "@/components/Skills";
import Stage from "@/components/Stage";
import { awards, experience, projects, stations } from "@/lib/data";
import { wear } from "@/lib/looks";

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

        <section id="about" className="about" {...wear("about")} aria-labelledby="about-title">
          <Tab name="About" />
          <Window />
          <div className="sheet">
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
          </div>
        </section>

        <section aria-labelledby="work-title">
          <h2 id="work-title" className="work-title">
            Projects
          </h2>
          <Contents />
          {projects.map((p, i) => (
            <Project key={p.id} project={p} station={stationOf(p.id)} place={`${i + 1} of ${projects.length}`} />
          ))}
        </section>

        <section aria-labelledby="experience-title">
          <h2 id="experience-title" className="sr-only">
            Experience
          </h2>
          {experience.map((job, i) => (
            <article key={job.id} id={job.id} className="job" {...wear(job.id)}>
              <Tab name="Experience" item={job.company} place={`${i + 1} of ${experience.length}`} />
              <div className="job-pin">
                <h3>{job.company}</h3>
                <Window />
                <div className="sheet">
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
              </div>
            </article>
          ))}
        </section>

        <Skills />

        <section id="awards" className="awards" {...wear("awards")} aria-labelledby="awards-title">
          <Tab name="Awards" />
          <Window />
          <div className="sheet">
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
          </div>
        </section>

        <Contact />
      </main>
    </>
  );
}
