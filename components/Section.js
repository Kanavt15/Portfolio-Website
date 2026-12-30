import { projects } from "@/lib/data";
import { css, looks } from "@/lib/looks";

/* The parts that divide the page into sections on phones. globals.css hides them on wide
   screens, where every section already has a screen to itself. */

/** The strip that stays at the top for as long as its section lasts. */
export function Tab({ name, item, place }) {
  return (
    <div className="tab" aria-hidden="true">
      <b>{name}</b>
      {item && <span className="tab-item">{item}</span>}
      {place && <span>{place}</span>}
    </div>
  );
}

/** The opening the section's object is seen through. lib/stage.js measures it. */
export function Window() {
  return <div className="window" data-window="" aria-hidden="true" />;
}

/** Every project in its own colours, ahead of the first one. */
export function Contents() {
  return (
    <ul className="contents">
      {projects.map(({ id, name, kind }) => {
        const { page, title, fg } = looks[id];
        return (
          <li key={id}>
            <a href={`#${id}`} style={{ background: css(page), color: css(fg), "--title": css(title) }}>
              <strong>{name}</strong>
              <span>{kind}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
