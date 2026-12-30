import Stretch from "./Stretch";
import Screens from "./Screens";
import { Tab, Window } from "./Section";
import { wear } from "@/lib/looks";

export default function Project({ project, station, place }) {
  const { id, name, em, summary, points, stack, live, liveLabel, source, screens } = project;
  return (
    <article id={id} className="project" {...wear(id)} aria-labelledby={`${id}-title`}>
      <Tab name="Projects" item={name} place={place} />
      <div className="project-title">
        <Stretch as="h3" id={`${id}-title`} station={station} em={em}>
          {name}
        </Stretch>
      </div>
      <Window />
      <div className="project-body sheet">
        <div className="project-text">
          <p className="lead">{summary}</p>
          <h4 className="label">What it does</h4>
          <ul>
            {points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <h4 className="label">Built with</h4>
          <p className="stack">{stack.join(", ")}</p>
          <p className="actions">
            <a className="button" href={live} target="_blank" rel="noreferrer">
              {liveLabel ?? "Open live demo"}
            </a>
            {source && (
              <a className="button quiet" href={source} target="_blank" rel="noreferrer">
                View source
              </a>
            )}
          </p>
        </div>
        <Screens name={name} screens={screens} />
      </div>
    </article>
  );
}
