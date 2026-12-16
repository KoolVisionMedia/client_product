import { Play } from 'lucide-react';
import { planPhoto } from '../../data/floorPlanMedia';
import type { Plan } from './content';

/**
 * "A finished home": the photographer's pictures of a built example of the plan, and its
 * video tour. Every tile opens in the full-screen viewer.
 */
type Props = {
  plan: Plan;
  onOpenPhoto: (planId: string, index: number) => void;
  onOpenFilm: (planId: string) => void;
};

export default function PlanGallery({ plan, onOpenPhoto, onOpenFilm }: Props) {
  return (
    <section id="finished" className="fp-sec fp-gallery" aria-labelledby="fp-gallery-h">
      <div className="fp-wrap">
        <header className="fp-head">
          <div>
            <h2 id="fp-gallery-h">A finished {plan.short}</h2>
            <p>{plan.photosNote}</p>
          </div>
        </header>
        <ul className="fp-mosaic">
          {plan.photos.map((ph) => (
            <li key={`${plan.id}-${ph.n}`} className={ph.n === 0 ? 'is-lead' : undefined}>
              <button type="button" onClick={() => onOpenPhoto(plan.id, ph.n)} aria-label={`Open photo: ${ph.caption}`}>
                <img
                  src={planPhoto(plan.id, ph.n, 800)}
                  srcSet={`${planPhoto(plan.id, ph.n, 240)} 240w, ${planPhoto(plan.id, ph.n, 800)} 800w, ${planPhoto(plan.id, ph.n, 1600)} 1600w`}
                  sizes={ph.n === 0 ? '(min-width: 900px) 50vw, 100vw' : '(min-width: 900px) 25vw, 50vw'}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </button>
            </li>
          ))}
          {plan.film && (
            <li className="is-film">
              <button type="button" onClick={() => onOpenFilm(plan.id)} aria-label={`Play the video tour: ${plan.film.caption}`}>
                <img src={plan.film.poster} alt="" loading="lazy" decoding="async" />
                <span className="fp-film-tag">
                  <Play aria-hidden="true" />
                  Video tour
                </span>
              </button>
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
