import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { PoweredBy } from '../components/PoweredBy';
import { SCREENS, GALLERY_GROUPS } from './registry';
import { ONBOARDING_FLOW } from '../data/flow';

/**
 * Portal launcher. Everything is entered through the Fastlane home, whose Northwind
 * Traders portal leads to the chooser — staff pick the internal sign-in, suppliers
 * pick the supplier sign-in (where returning vendors and invited newcomers alike
 * verify a one-time code). Onboarding itself is reached from that flow, not linked
 * directly, so onboarding-spine screens (`ONBOARDING_FLOW`) are NOT listed
 * individually; what remains are the supporting / fallback screens (branches,
 * terminal states, internal app, emails).
 */

interface EntryCard {
  to: string;
  eyebrow: string;
  title: string;
  body: string;
  icon: string;
}

const ENTRY_CARDS: EntryCard[] = [
  {
    to: '/fastlane',
    eyebrow: 'Start here',
    title: 'Fastlane home',
    body: 'The Fastlane platform home. Enter the Northwind Traders portal to sign in as staff or onboard as a supplier.',
    icon: 'rocket_launch',
  },
];

export default function Gallery() {
  const inFlow = new Set<string>(ONBOARDING_FLOW);
  const visible = SCREENS.filter((s) => !s.hideFromGallery && !inFlow.has(s.path));

  return (
    <div className="bg-background min-h-screen font-sans">
      <div className="max-w-5xl mx-auto p-margin-mobile md:p-margin-desktop space-y-gutter">
        <header className="border-b border-border-hairline pb-4">
          <div className="text-mono-eyebrow text-text-faint uppercase mb-1">Northwind · Design System</div>
          <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Onboarding Portal</h1>
          <p className="text-body-base text-on-surface-variant mt-1">
            The experience starts at the Fastlane home
            {visible.length > 0 ? `, plus ${visible.length} supporting & fallback screens` : ''}.
          </p>
        </header>

        {/* Portal entry — the Fastlane home. Staff/supplier sign-in is reached from there. */}
        <div className="grid grid-cols-1 gap-4">
          {ENTRY_CARDS.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="block relative bg-surface-pure border border-border-hairline rounded-lg shadow-card overflow-hidden hover:border-primary-container transition-colors"
            >
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary-container" />
              <div className="p-6 pl-7 flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0">
                  <Icon name={card.icon} fill />
                </div>
                <div className="flex-grow">
                  <div className="text-mono-eyebrow text-text-faint uppercase mb-1">{card.eyebrow}</div>
                  <h2 className="text-headline-md text-text-near-black">{card.title}</h2>
                  <p className="text-body-base text-on-surface-variant mt-1">{card.body}</p>
                </div>
                <Icon name="arrow_forward" className="text-primary shrink-0" />
              </div>
            </Link>
          ))}
        </div>

        {/* Supporting & fallback screens (everything not on the spine) */}
        {GALLERY_GROUPS.map((group) => {
          const items = visible.filter((s) => s.group === group);
          if (!items.length) return null;
          return (
            <section key={group} className="space-y-4">
              <h2 className="text-mono-eyebrow text-text-faint uppercase">{group}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((s) => (
                  <Link
                    key={s.path}
                    to={s.path}
                    className="bg-surface-pure border border-border-hairline rounded-lg p-5 hover:shadow-card transition-shadow group"
                  >
                    <div className="flex items-start justify-between">
                      <div className="w-10 h-10 rounded-lg bg-secondary-container text-primary flex items-center justify-center">
                        <Icon name={s.icon} fill />
                      </div>
                      <Icon name="arrow_forward" className="text-text-faint group-hover:text-primary transition-colors" />
                    </div>
                    <h3 className="text-headline-md text-text-near-black mt-4">{s.title}</h3>
                    <p className="text-metadata text-text-faint mt-1 uppercase">{s.archetype}</p>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}

        <PoweredBy className="border-t border-border-hairline" />
      </div>
    </div>
  );
}
