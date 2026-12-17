import { useState, useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { motion, AnimatePresence, useReducedMotion, useScroll } from 'motion/react';
import { ChevronDown, ArrowRight, ArrowUpRight, Phone } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { RUSTIC_PINES_LIVE } from '../data/rusticPinesLaunch';
import { blogPosts, blogPostPath } from '../data/blogPosts';
import ButtonGlow from './ui/ButtonGlow';
import { useDialog } from '../hooks/useDialog';

/**
 * Site navigation: a full-width, square-cornered bar fixed to the top of the
 * window, in the site's deep green with a gold hairline along its lower edge.
 *
 *     [ logo ] | Company  Homes  Our Process  Resources        (phone) | [ Contact Us ]
 *
 * Desktop:
 *  - the links run the full height of the bar; a short gold rule on the bar's
 *    lower edge marks the current section and slides to the link under the
 *    cursor (one shared element, moved by transform);
 *  - once the page is scrolled the bar gains a shadow, and a thin gold line
 *    along the lower edge shows how far down the page you are;
 *  - Company, Homes and Resources open a paper-coloured panel directly under
 *    the bar, as wide as the window: the section's pages with a one-line
 *    description on the left, picture cards on the right (featured pages; the
 *    latest articles under Resources). Hover, click or keyboard open it; Escape
 *    closes it; Tab moves from the button into the panel and on to the next link.
 * Phones / tablets: logo left, call and menu buttons right; the menu opens full
 * screen as a plain list under the same bar, with Call and Contact Us pinned at
 * the bottom (a modal dialog: focus moves in, Escape closes it).
 *
 * Solid colour throughout: no blur, masks, clip-paths or filters (they have
 * failed on the owner's GPU; see RusticPines.tsx). Only transform and opacity
 * animate. Card images are small WebP copies (public/assets/menu/), loaded
 * only when a panel first opens (960px wide, for sharp 2x screens).
 */

type NavLink = { name: string; href: string; desc?: string };
type Feature = { title: string; href: string; image: string; fallback?: string };
type NavItem = { name: string; href?: string; dropdown?: NavLink[]; featuredLabel?: string; featured?: Feature[] };

const EASE = [0.16, 1, 0.3, 1] as const;
const PHONE = { label: '(931) 221-2566', href: 'tel:9312212566' };

const menuImage = (slug: string) => `/assets/menu/blog-${slug}.webp`;
// Newest two posts. Each uses a small copy in public/assets/menu/ (blog-<slug>.webp);
// a new post without one yet falls back to its full-size image.
const LATEST_POSTS: Feature[] = blogPosts.slice(0, 2).map((p) => ({
  title: p.title,
  href: blogPostPath(p.slug),
  image: menuImage(p.slug),
  fallback: p.image,
}));

const NAV_ITEMS: NavItem[] = [
  {
    name: 'Company',
    dropdown: [
      { name: 'About Us', href: '/about-us', desc: 'Our story, our team, and the partners we build with.' },
      { name: 'Testimonials', href: '/testimonials', desc: 'Reviews from our homeowners, plus seminars and community events.' },
    ],
    featuredLabel: 'Featured',
    featured: [
      { title: 'Meet the Homefront Builders team', href: '/about-us', image: '/assets/menu/team.webp' },
      { title: "Sip N' Swag: Thanksgiving, and our other community events", href: '/testimonials', image: '/assets/menu/sip-n-swag.webp' },
    ],
  },
  {
    name: 'Homes',
    dropdown: [
      { name: 'Current Builds', href: '/listings', desc: 'Homes for sale now and homes under construction.' },
      { name: 'Floorplans', href: '/floorplans', desc: 'Plans ready to build as drawn, or to make your own.' },
      // Hidden until the launch switch is on (RUSTIC_PINES_LIVE in src/data/rusticPinesLaunch.ts).
      ...(RUSTIC_PINES_LIVE
        ? [{ name: 'Rustic Pines', href: '/rustic-pines', desc: '41 wooded homesites at Paris Landing, near Kentucky Lake.' }]
        : []),
    ],
    featuredLabel: RUSTIC_PINES_LIVE ? 'Now selling' : 'Featured',
    featured: [
      ...(RUSTIC_PINES_LIVE
        ? [{ title: 'Rustic Pines at Paris Landing: lots from $79,000', href: '/rustic-pines', image: '/assets/menu/rustic-pines-logo.webp' }]
        : []),
      { title: 'The Harmony: 4 bedrooms, 3.5 baths, from 2,860 sq ft', href: '/floorplans', image: '/assets/menu/harmony.webp' },
    ],
  },
  { name: 'Our Process', href: '/process' },
  {
    name: 'Resources',
    dropdown: [
      { name: 'Blog', href: '/blog', desc: 'Guides to land, loans, costs and design for building in Middle Tennessee.' },
      { name: 'Warranties', href: '/warranties', desc: 'A 10-year Quality Builders Warranty, backed by Liberty Mutual.' },
    ],
    featuredLabel: 'Latest articles',
    featured: LATEST_POSTS,
  },
];
const HOME: NavLink = { name: 'Home', href: '/' };
const CONTACT: NavLink = { name: 'Contact Us', href: '/contact-us' };

const isActive = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
const itemActive = (pathname: string, item: NavItem) =>
  item.href ? isActive(pathname, item.href) : !!item.dropdown?.some((d) => isActive(pathname, d.href));
const panelId = (name: string) => `nav-panel-${name.toLowerCase().replace(/\s+/g, '-')}`;

export default function Navbar() {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 40);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // A new page closes any open menu.
  useEffect(() => {
    setOpenMenu(null);
    setHovered(null);
    setMobileMenuOpen(false);
  }, [pathname]);

  // Escape closes the open panel (focus back on its button).
  useEffect(() => {
    if (!openMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      triggerRefs.current[openMenu]?.focus();
      setOpenMenu(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openMenu]);

  // The full-screen mobile menu is a modal dialog (focus in and back, Tab kept
  // inside, Escape closes it, the page behind holds still).
  const overlayRef = useRef<HTMLDivElement>(null);
  useDialog(mobileMenuOpen, () => setMobileMenuOpen(false), overlayRef);

  const activeItem = NAV_ITEMS.find((item) => itemActive(pathname, item))?.name ?? null;
  // The gold rule follows the cursor or the open panel, else rests on the current section.
  const markOn = hovered ?? openMenu ?? activeItem;
  const openItem = NAV_ITEMS.find((i) => i.name === openMenu && i.dropdown);

  const focusables = () =>
    panelRef.current ? [...panelRef.current.querySelectorAll<HTMLElement>('a[href]')] : [];

  // Keyboard flow: Tab from an open menu's button goes into its panel; Tab past
  // the panel's last link goes on to the next top-level link (closing it), and
  // Shift+Tab from its first link goes back to the button.
  const onTriggerKeyDown = (e: ReactKeyboardEvent, name: string) => {
    if (e.key === 'Tab' && !e.shiftKey && openMenu === name) {
      const first = focusables()[0];
      if (first) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  const onPanelKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Tab' || !openItem) return;
    const items = focusables();
    const index = NAV_ITEMS.indexOf(openItem);
    if (!e.shiftKey && document.activeElement === items[items.length - 1]) {
      e.preventDefault();
      setOpenMenu(null);
      (itemRefs.current[index + 1] ?? document.getElementById('nav-cta'))?.focus();
    } else if (e.shiftKey && document.activeElement === items[0]) {
      e.preventDefault();
      triggerRefs.current[openItem.name]?.focus();
    }
  };

  // Current section / hovered link: a short gold rule on the bar's lower edge.
  const mark = (name: string) =>
    markOn === name && (
      <motion.span
        layoutId="nav-mark"
        aria-hidden="true"
        className="absolute inset-x-3 bottom-0 h-[2px] bg-[#c9a96e] xl:inset-x-4"
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 40 }}
      />
    );

  const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#c9a96e]/80';
  const linkCls = `relative flex h-full items-center gap-1.5 whitespace-nowrap px-3 xl:px-4 font-sans text-[0.72rem] 3xl:text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-white/75 transition-colors duration-300 hover:text-white ${ring}`;
  const iconBtn = `flex h-11 w-11 items-center justify-center text-white ${ring}`;
  const label = 'font-sans text-[10px] 3xl:text-[11px] font-semibold uppercase tracking-[0.3em]';

  const logo = (onClick?: () => void) => (
    <Link
      to="/"
      aria-label="Homefront Builders home"
      onClick={onClick}
      className={`flex h-full shrink-0 items-center ${ring}`}
      onMouseEnter={() => setOpenMenu(null)}
    >
      <img
        src="/logo-light.webp"
        alt="Homefront Builders, custom home builder in Clarksville, TN"
        width={381}
        height={150}
        className="h-9 w-auto lg:h-10 3xl:h-11"
      />
    </Link>
  );

  const mobileItems: NavItem[] = [HOME, ...NAV_ITEMS];

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50">
        <motion.div
          className="relative"
          initial={{ y: -90 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          onMouseLeave={() => {
            setHovered(null);
            setOpenMenu(null);
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpenMenu(null);
          }}
        >
          <nav aria-label="Main" className="relative z-10 h-[60px] border-b border-[#c9a96e]/30 bg-[#1b2518] lg:h-[72px] 3xl:h-20">
            {/* Shadow under the bar once the page has moved (fades by opacity). */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 shadow-[0_14px_30px_-14px_rgba(8,12,6,0.7)] transition-opacity duration-500 ${
                isScrolled && !openMenu ? 'opacity-100' : 'opacity-0'
              }`}
            />

            <div className="relative mx-auto flex h-full max-w-site items-stretch px-4 md:px-8 lg:px-12">
              {logo()}

              {/* Desktop: section links */}
              <span aria-hidden="true" className="ml-7 mr-4 hidden h-7 w-px self-center bg-white/15 lg:block xl:ml-9 xl:mr-5" />
              <ul className="hidden items-stretch lg:flex" onMouseLeave={() => setHovered(null)}>
                {NAV_ITEMS.map((item, i) => {
                  const active = itemActive(pathname, item);
                  const open = openMenu === item.name;
                  return (
                    <li
                      key={item.name}
                      onMouseEnter={() => {
                        setHovered(item.name);
                        setOpenMenu(item.dropdown ? item.name : null);
                      }}
                    >
                      {item.href ? (
                        <Link
                          ref={(el) => {
                            itemRefs.current[i] = el;
                          }}
                          to={item.href}
                          aria-current={active ? 'page' : undefined}
                          className={`${linkCls} ${active ? 'text-white' : ''}`}
                          onFocus={() => {
                            setHovered(item.name);
                            setOpenMenu(null);
                          }}
                          onBlur={() => setHovered(null)}
                        >
                          {item.name}
                          {mark(item.name)}
                        </Link>
                      ) : (
                        <button
                          ref={(el) => {
                            triggerRefs.current[item.name] = el;
                            itemRefs.current[i] = el;
                          }}
                          type="button"
                          aria-expanded={open}
                          aria-controls={open ? panelId(item.name) : undefined}
                          className={`${linkCls} ${active || open ? 'text-white' : ''}`}
                          onClick={(e) => {
                            // Keyboard (detail 0) toggles; a mouse click or tap on a panel
                            // the hover already opened leaves it open.
                            if (e.detail === 0) setOpenMenu((m) => (m === item.name ? null : item.name));
                            else setOpenMenu(item.name);
                          }}
                          onKeyDown={(e) => onTriggerKeyDown(e, item.name)}
                        >
                          {item.name}
                          <ChevronDown
                            size={13}
                            strokeWidth={2.25}
                            aria-hidden="true"
                            className={`transition-transform duration-300 ${open ? 'rotate-180 text-[#c9a96e]' : 'opacity-60'}`}
                          />
                          {mark(item.name)}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>

              {/* Right: call + menu (phones/tablets) / phone + contact (desktop) */}
              <div className="ml-auto flex items-center">
                <a href={PHONE.href} aria-label={`Call Homefront Builders at ${PHONE.label}`} className={`lg:hidden ${iconBtn}`}>
                  <Phone className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className={`lg:hidden -mr-2.5 ${iconBtn}`}
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open menu"
                  aria-expanded={mobileMenuOpen}
                >
                  <span className="flex w-[22px] flex-col gap-[5px]" aria-hidden="true">
                    <span className="block h-[1.5px] w-full bg-current" />
                    <span className="block h-[1.5px] w-full bg-current" />
                    <span className="block h-[1.5px] w-full bg-current" />
                  </span>
                </button>

                <a
                  href={PHONE.href}
                  className={`hidden h-11 items-center gap-2.5 px-3 font-sans text-[0.82rem] font-medium tracking-[0.04em] text-white/80 transition-colors duration-300 hover:text-white xl:inline-flex 3xl:text-[0.9rem] ${ring}`}
                  onMouseEnter={() => setOpenMenu(null)}
                >
                  <Phone className="h-[15px] w-[15px] text-[#c9a96e]" strokeWidth={1.75} aria-hidden="true" />
                  {PHONE.label}
                </a>
                <span aria-hidden="true" className="ml-3 mr-6 hidden h-7 w-px bg-white/15 xl:block" />
                <Link
                  id="nav-cta"
                  to={CONTACT.href}
                  aria-current={isActive(pathname, CONTACT.href) ? 'page' : undefined}
                  onMouseEnter={() => {
                    setHovered(null);
                    setOpenMenu(null);
                  }}
                  className="btn-glow group hidden lg:inline-flex h-11 items-center gap-2.5 rounded-sm bg-[#c9a96e] px-6 font-sans text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#1b2518] hover:bg-[#d8bb84] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1b2518] 3xl:h-12 3xl:text-[0.8rem]"
                >
                  <ButtonGlow />
                  {CONTACT.name}
                  <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            {/* How far down the page you are: a thin gold line on the bar's lower edge. */}
            <motion.span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 -bottom-px h-px origin-left bg-[#e2c991] transition-opacity duration-500 ${
                isScrolled && !openMenu ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ scaleX: scrollYProgress }}
            />
          </nav>

          {/* Desktop panel for the open section: flush under the bar, window-wide. */}
          <AnimatePresence>
            {openItem && (
              <motion.div
                key={openItem.name}
                ref={panelRef}
                id={panelId(openItem.name)}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.26, ease: EASE }}
                onKeyDown={onPanelKeyDown}
                className="absolute inset-x-0 top-full hidden border-b border-primary/15 bg-[#F7F5EF] shadow-[0_30px_60px_-28px_rgba(8,12,6,0.55)] lg:block"
              >
                <div className="mx-auto grid max-w-site grid-cols-12 gap-10 px-12 py-9 xl:gap-14 xl:py-10">
                  <div className="col-span-4">
                    <p className={`${label} mb-3 text-accent`}>{openItem.name}</p>
                    <ul className="border-t border-primary/15">
                      {openItem.dropdown!.map((d, i) => {
                        const here = isActive(pathname, d.href);
                        return (
                          <motion.li
                            key={d.href}
                            className="border-b border-primary/15"
                            initial={reduce ? false : { opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35, delay: 0.04 + i * 0.05, ease: EASE }}
                          >
                            <Link
                              to={d.href}
                              aria-current={here ? 'page' : undefined}
                              className="group relative block py-4 pl-4 pr-2 transition-colors duration-300 hover:bg-white focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#c9a96e]"
                            >
                              {/* Gold rule down the left: shown for the current page, on hover otherwise. */}
                              <span
                                aria-hidden="true"
                                className={`absolute inset-y-0 left-0 w-[2px] bg-accent transition-opacity duration-300 ${
                                  here ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                                }`}
                              />
                              <span className="flex items-center justify-between gap-3 font-serif text-xl leading-tight text-primary">
                                {d.name}
                                <ArrowRight
                                  aria-hidden="true"
                                  className="h-4 w-4 shrink-0 -translate-x-1.5 text-accent-dark opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                                />
                              </span>
                              {d.desc && (
                                <span className="mt-1.5 block font-sans text-[0.8rem] leading-relaxed text-primary-light">{d.desc}</span>
                              )}
                            </Link>
                          </motion.li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="col-span-8">
                    <p className={`${label} mb-3 text-accent`}>{openItem.featuredLabel}</p>
                    <ul className="grid grid-cols-2 gap-6 border-t border-primary/15 pt-5 xl:gap-8">
                      {openItem.featured!.map((f, i) => (
                        <motion.li
                          key={f.href + f.title}
                          initial={reduce ? false : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: 0.08 + i * 0.06, ease: EASE }}
                        >
                          <Link
                            to={f.href}
                            className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a96e] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F7F5EF]"
                          >
                            <span className="block aspect-[2/1] overflow-hidden rounded-sm bg-surface-alt ring-1 ring-primary/10">
                              <img
                                src={f.image}
                                alt=""
                                width={960}
                                height={480}
                                decoding="async"
                                onError={(e) => {
                                  if (f.fallback && !e.currentTarget.src.endsWith(f.fallback)) e.currentTarget.src = f.fallback;
                                }}
                                className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                              />
                            </span>
                            <span className="mt-3 flex items-start justify-between gap-4 font-serif text-lg leading-snug text-primary">
                              {f.title}
                              <ArrowUpRight
                                aria-hidden="true"
                                className="mt-1 h-4 w-4 shrink-0 text-accent-dark opacity-50 transition-opacity duration-300 group-hover:opacity-100"
                              />
                            </span>
                          </Link>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </header>

      {/* Phone / tablet menu: full screen, under a copy of the bar. */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            ref={overlayRef}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="dark-context fixed inset-0 z-[60] flex flex-col bg-[#1b2518]"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-[#c9a96e]/30 px-4 md:px-8">
              {logo(() => setMobileMenuOpen(false))}
              <button
                data-autofocus
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className={`-mr-2.5 ${iconBtn}`}
              >
                <span className="relative block h-[22px] w-[22px]" aria-hidden="true">
                  <span className="absolute left-0 top-[10px] block h-[1.5px] w-full rotate-45 bg-current" />
                  <span className="absolute left-0 top-[10px] block h-[1.5px] w-full -rotate-45 bg-current" />
                </span>
              </button>
            </div>

            <nav aria-label="Menu" className="flex-1 overflow-y-auto overscroll-contain px-6 pb-8 pt-2 md:px-10">
              <div className="mx-auto max-w-xl">
                {mobileItems.map((item, i) => {
                  const row = (l: NavLink) => {
                    const here = isActive(pathname, l.href);
                    return (
                      <Link
                        key={l.href}
                        to={l.href}
                        aria-current={here ? 'page' : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`group relative flex items-center justify-between gap-4 border-b border-white/10 py-3.5 font-serif text-[1.45rem] leading-tight transition-colors md:text-[1.7rem] ${ring} ${
                          here ? 'pl-4 text-[#c9a96e]' : 'text-white active:text-[#c9a96e]'
                        }`}
                      >
                        {here && <span aria-hidden="true" className="absolute inset-y-3 left-0 w-[2px] bg-[#c9a96e]" />}
                        {l.name}
                        <ArrowRight aria-hidden="true" className={`h-4 w-4 shrink-0 ${here ? 'text-[#c9a96e]' : 'text-white/35'}`} />
                      </Link>
                    );
                  };
                  return (
                    <motion.div
                      key={item.name}
                      initial={reduce ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.08 + i * 0.045, duration: 0.4, ease: EASE }}
                    >
                      {item.href ? (
                        // A lone page after a section gets the section's spacing, so it
                        // doesn't read as part of the list above it.
                        <div className={i > 0 ? 'mt-7 border-t border-white/10' : ''}>{row(item as NavLink)}</div>
                      ) : (
                        <div role="group" aria-label={item.name}>
                          {/* Section name as a small gold label, its pages in the serif face:
                              the same pairing as the desktop panel. */}
                          <p className={`${label} border-b border-white/10 pb-2.5 pt-7 text-[#c9a96e]`}>{item.name}</p>
                          {item.dropdown?.map(row)}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </nav>

            {/* Always in reach: call and contact. */}
            <div className="shrink-0 border-t border-[#c9a96e]/30 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8">
              <div className="mx-auto grid max-w-xl grid-cols-2 gap-3">
                <a
                  href={PHONE.href}
                  className={`flex h-12 items-center justify-center gap-2.5 rounded-sm border border-white/30 font-sans text-[0.8rem] font-medium tracking-[0.04em] text-white ${ring}`}
                >
                  <Phone className="h-4 w-4 text-[#c9a96e]" strokeWidth={1.75} aria-hidden="true" />
                  {PHONE.label}
                </a>
                <Link
                  to={CONTACT.href}
                  aria-current={isActive(pathname, CONTACT.href) ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-12 items-center justify-center gap-2 rounded-sm bg-[#c9a96e] font-sans text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#1b2518] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1b2518]"
                >
                  {CONTACT.name}
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
