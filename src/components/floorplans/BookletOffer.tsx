import ButtonGlow from '../ui/ButtonGlow';
import { BOOKLET_ONLY, PLANS, track } from './content';

/**
 * The booklet, offered beside the page title.
 *
 * The printed booklet's own cover stands at the top of the page, slipped in behind the plan
 * book, with one button that turns the book to the request form. It is the first thing on the
 * page after the title because the booklet request is what the page is for.
 *
 * The little booklet lifts and its cover peels back under the cursor (transform only). It is
 * a picture of the button's promise, so it is hidden from assistive technology and the button
 * carries the action.
 */
type Props = { onRequest: () => void };

const TOTAL = PLANS.length + BOOKLET_ONLY.length;
const NUMBER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const word = (n: number) => NUMBER[n] ?? String(n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function BookletOffer({ onRequest }: Props) {
  const ask = (from: 'button' | 'cover') => {
    track('floor_plan_booklet_offer', { from });
    onRequest();
  };

  return (
    <aside className="fp-offer" aria-labelledby="fp-offer-h">
      <div className="fp-mini" aria-hidden="true" onClick={() => ask('cover')}>
        <span className="fp-mini-inside" />
        <span className="fp-mini-cover">
          <img src="/assets/floorplans/floorplan-booklet-cover.webp" width={594} height={919} alt="" decoding="async" />
        </span>
      </div>
      <div className="fp-offer-text">
        <div className="fp-offer-words">
          <h2 id="fp-offer-h" className="fp-offer-title">
            The full plan booklet
          </h2>
          <p className="fp-offer-sub">
            All {word(TOTAL)} plans, free by email.
            <span className="fp-offer-more">
              {' '}
              {cap(word(BOOKLET_ONLY.length))} larger homes are only in the booklet.
            </span>
          </p>
        </div>
        <button type="button" className="fp-btn fp-btn--gold btn-glow" onClick={() => ask('button')}>
          <ButtonGlow />
          Request the booklet
        </button>
      </div>
    </aside>
  );
}
