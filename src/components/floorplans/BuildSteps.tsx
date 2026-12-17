import { Link } from 'react-router-dom';
import { BUILD_PHASES } from './content';

/**
 * From plan to keys: the ten phases every Homefront build goes through, in order, with the
 * printed "steps to building" handout beside them.
 */
type Props = { onOpenHandout: () => void };

export default function BuildSteps({ onOpenHandout }: Props) {
  return (
    <section className="fp-sec fp-steps" aria-labelledby="fp-steps-h">
      <div className="fp-wrap">
        <header className="fp-head">
          <div>
            <h2 id="fp-steps-h">From the plan to the keys</h2>
            <p>
              Once you have picked a plan, every Homefront home is built in the same ten phases.{' '}
              <Link to="/process">See how we work with you along the way.</Link>
            </p>
          </div>
        </header>
        <div className="fp-steps-grid">
          <ol className="fp-phases">
            {BUILD_PHASES.map((phase, i) => (
              <li key={phase.title}>
                <span className="fp-phase-n" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{phase.title}</h3>
                <p>{phase.text}</p>
              </li>
            ))}
          </ol>
          <button type="button" className="fp-handout" onClick={onOpenHandout}>
            <img
              src="/assets/floorplans/steps-to-building-image.webp"
              width={596}
              height={917}
              alt="The Homefront steps to building handout"
              loading="lazy"
              decoding="async"
            />
            <span>Open the steps to building handout</span>
          </button>
        </div>
      </div>
    </section>
  );
}
