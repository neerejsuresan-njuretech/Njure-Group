import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { VERTICALS, type Product } from '../data/verticals';

const venture = VERTICALS.find((v) => v.id === 'njure-entertainments')!;
const [trueCity, ...quickGames] = venture.products!;

/** Each game's own cover, by address */
const COVERS: Record<string, string> = {
  'https://play.njuregroup.in': '/ventures/true-city.webp',
  'https://funzone.njuregroup.in': '/ventures/funzone.webp',
  'https://ludo.njuregroup.in': '/ventures/ludo.webp',
};

const PlayLink: React.FC<{ game: Product; label: string }> = ({ game, label }) => (
  <a
    href={game.url}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-red-700 hover:bg-red-600 rounded-lg shadow-lg shadow-black/30 transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-amber-400"
  >
    <span>{label}</span>
    <ExternalLink className="w-4 h-4" />
  </a>
);

export const EntertainmentsFeature: React.FC = () => (
  <section
    id={venture.id}
    aria-labelledby="entertainments-heading"
    className="relative scroll-mt-20 py-20 md:py-28 bg-[#061812] border-b border-amber-200/10"
  >
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 md:space-y-12">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-amber-200">{venture.division}</p>
        <h2
          id="entertainments-heading"
          className="mt-2 text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight"
        >
          {venture.name}
        </h2>
        <p className="mt-3 text-lg sm:text-xl font-semibold text-white leading-snug">{venture.tagline}</p>
        <p className="mt-3 text-base text-slate-100 leading-relaxed">{venture.summary}</p>
        <Link
          to={`/verticals/#${venture.id}`}
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300 hover:text-amber-200"
        >
          <span>About Njure Entertainments</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <article className="grid lg:grid-cols-12 rounded-2xl overflow-hidden bg-[#0b261d] border border-amber-200/15 shadow-xl">
        <img
          src={COVERS[trueCity.url]}
          alt="True City, The Mirror World: the title over a Kerala backwater town at dusk"
          width={1200}
          height={630}
          loading="lazy"
          decoding="async"
          className="lg:col-span-7 w-full h-full object-cover"
        />
        <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{trueCity.name}</h3>
          <p className="mt-3 text-base text-slate-200 leading-relaxed">{trueCity.summary}</p>
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center">
            <PlayLink game={trueCity} label="Play True City" />
          </div>
          <p className="mt-4 text-sm text-slate-300">{trueCity.note}</p>
        </div>
      </article>

      <div className="grid md:grid-cols-2 gap-6 md:gap-8">
        {quickGames.map((game) => (
          <article key={game.url} className="flex flex-col rounded-2xl overflow-hidden bg-[#0b261d] border border-amber-200/15 shadow-xl">
            <img
              src={COVERS[game.url]}
              alt=""
              width={960}
              height={504}
              loading="lazy"
              decoding="async"
              className="w-full h-auto"
            />
            <div className="flex-1 flex flex-col p-6 sm:p-8">
              <h3 className="text-2xl font-extrabold text-white tracking-tight">{game.name}</h3>
              <p className="mt-2 mb-6 text-base text-slate-200 leading-relaxed">{game.summary}</p>
              <div className="mt-auto flex flex-col sm:flex-row">
                <PlayLink game={game} label={`Play ${game.name.split(' ')[0]}`} />
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default EntertainmentsFeature;
