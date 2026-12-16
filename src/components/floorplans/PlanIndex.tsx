import { Lock } from 'lucide-react';
import ButtonGlow from '../ui/ButtonGlow';
import { BOOKLET_ONLY, PLANS } from './content';

/**
 * The book's contents page: all nine plans. The five that are open here turn the book to
 * their pages; the other four are in the booklet, which the button asks for.
 */
type Props = {
  onPlan: (planId: string) => void;
  onBooklet: () => void;
};

export default function PlanIndex({ onPlan, onBooklet }: Props) {
  return (
    <section className="fp-sec fp-index" aria-labelledby="fp-index-h">
      <div className="fp-wrap fp-index-grid">
        <div className="fp-index-lead">
          <h2 id="fp-index-h">Nine plans in the book. Five of them are open here.</h2>
          <p>
            The other four are our larger homes. They are in the full floor plan booklet, which our team sends by email when you ask
            for it.
          </p>
          <button type="button" className="fp-btn fp-btn--gold btn-glow" onClick={onBooklet}>
            <ButtonGlow />
            Request the booklet
          </button>
        </div>
        <ol className="fp-toc">
          {PLANS.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onPlan(p.id)}>
                <span className="fp-toc-name">{p.name}</span>
                <span className="fp-toc-dots" aria-hidden="true" />
                <span className="fp-toc-facts">
                  {p.sqft} sq ft, {p.beds} bedrooms
                </span>
              </button>
            </li>
          ))}
          {BOOKLET_ONLY.map((p) => (
            <li key={p.name} className="is-sealed">
              <button type="button" onClick={onBooklet} aria-label={`${p.name}, ${p.sqft} square feet, ${p.beds} bedrooms: in the booklet. Request the booklet.`}>
                <span className="fp-toc-name">
                  <Lock aria-hidden="true" />
                  {p.name}
                </span>
                <span className="fp-toc-dots" aria-hidden="true" />
                <span className="fp-toc-facts">
                  {p.sqft} sq ft, {p.beds} bedrooms
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
