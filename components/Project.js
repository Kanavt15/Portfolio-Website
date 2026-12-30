import Stretch from "./Stretch";
import Screens from "./Screens";
import { turboCss } from "@/lib/turbo";

export default function Project({ project, station }) {
  const { id, name, fg, em, t, summary, points, stack, live, liveLabel, source, screens } = project;
  return (
    <article id={id} className="project" data-fg={fg} aria-labelledby={`${id}-title`} style={{ "--own": turboCss(t) }}>
      <div className="project-title">
        <Stretch as="h3" id={`${id}-title`} station={station} em={em}>
          {name}
        </Stretch>
      </div>
      <div className="project-body">
        <div className="project-text">
          <p className="lead">{summary}</p>
          <ul>
            {points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p className="stack">
            <span className="sr-only">Built with </span>
            {stack.join(", ")}
          </p>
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
