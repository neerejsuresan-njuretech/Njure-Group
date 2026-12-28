import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, ExternalLink } from 'lucide-react';
import { VERTICALS } from '../data/verticals';
import { useSeason } from '../lib/useSeason';

/** The 3D world has a place for each of these four. Njure Entertainments follows in its own section. */
const STOPS = VERTICALS.slice(0, 4);

const primary =
  'inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-red-700 hover:bg-red-600 rounded-lg shadow-lg shadow-black/40 active:scale-[0.98] transition-all whitespace-nowrap focus-visible:ring-2 focus-visible:ring-amber-400';
const secondary =
  'inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-medium text-amber-50 bg-black/45 hover:bg-black/65 border border-amber-100/30 rounded-lg transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-amber-400';

/** One stop on the water. The text holds still while the camera arrives. */
const Stop: React.FC<{ station: number; side: 'left' | 'right'; labelledBy: string; children: React.ReactNode }> = ({
  station,
  side,
  labelledBy,
  children,
}) => (
  <section data-station={station} aria-labelledby={labelledBy} className={station === 0 ? 'relative h-[135svh] -mt-20' : 'relative h-[165svh]'}>
    <div className="sticky top-0 h-svh flex items-end lg:items-center">
      <div aria-hidden="true" className={`journey-shade journey-shade-${side}`} />
      <div className="relative w-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pb-8 sm:pb-12 lg:pb-0 lg:pt-20">
        <div className={`max-w-xl lg:max-w-[29rem] xl:max-w-[33rem] ${side === 'right' ? 'lg:ml-auto' : ''}`}>{children}</div>
      </div>
    </div>
  </section>
);

export const Journey: React.FC = () => {
  const greeting = useSeason();

  return (
    <>
      <Stop station={0} side="left" labelledBy="journey-start">
        <p className="font-script text-2xl text-amber-200">{greeting ? greeting.kicker : 'The Blueprint for a Bolder World'}</p>
        <h1
          id="journey-start"
          className="mt-3 text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight leading-[1.08] [text-wrap:balance]"
        >
          Engineering the Future. <span className="text-amber-200">Empowering Commerce.</span>
        </h1>
        <p className="mt-5 text-base sm:text-lg text-slate-100 leading-relaxed">
          Njure Group brings together technology, handloom, rentals, clean mobility and games, from Vattoli Bazar in
          Kozhikode, Kerala.
        </p>
        <div className="mt-7 flex flex-col sm:flex-row gap-3">
          <a href="#njure-tech" className={primary}>
            <span>Meet our five businesses</span>
            <ArrowDown className="w-4 h-4" />
          </a>
          <Link to="/contact/" className={secondary}>
            Partner with us
          </Link>
        </div>
      </Stop>

      {STOPS.map((v, i) => (
        <div key={v.id} id={v.id}>
          <Stop station={i + 1} side={i % 2 ? 'left' : 'right'} labelledBy={`${v.id}-title`}>
            <p className="text-sm font-medium text-amber-200">
              {v.division}
              {v.status !== 'Operational' && <span className="text-slate-200"> · {v.status}</span>}
            </p>
            <h2 id={`${v.id}-title`} className="mt-2 text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight">
              {v.name}
            </h2>
            <p className="mt-3 text-lg sm:text-xl font-semibold text-white leading-snug [text-wrap:balance]">{v.tagline}</p>
            <p className="mt-3 text-base text-slate-100 leading-relaxed">{v.summary}</p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              {v.externalLink && (
                <a href={v.externalLink} target="_blank" rel="noopener noreferrer" className={primary}>
                  <span>Visit {v.name}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
              <Link to={`/verticals/#${v.id}`} aria-label={`Read more about ${v.name}`} className={v.externalLink ? secondary : primary}>
                <span>Read more</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </Stop>
        </div>
      ))}
    </>
  );
};

export default Journey;
