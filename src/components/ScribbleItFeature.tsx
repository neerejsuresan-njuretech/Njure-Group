import React from 'react';
import { ArrowRight, Code2, ExternalLink, MonitorDown, ShieldCheck, Users } from 'lucide-react';

const POINTS = [
  {
    icon: Code2,
    title: 'Free and open source',
    text: 'Licensed under AGPL-3.0, with no per-seat fees. Read the code, host it yourself or contribute.',
  },
  {
    icon: Users,
    title: 'Four separate portals',
    text: 'Dedicated spaces for administrators, access managers, IT staff and the people they support.',
  },
  {
    icon: ShieldCheck,
    title: 'People stay in charge',
    text: 'AI can suggest and summarise. Every restricted decision still needs a person to approve it.',
  },
  {
    icon: MonitorDown,
    title: 'Web and desktop',
    text: 'Runs in the browser, with installers for Windows, macOS and Linux. Android is in development.',
  },
];

export const ScribbleItFeature: React.FC = () => (
  <section
    aria-labelledby="scribble-it-heading"
    className="py-20 md:py-28 bg-[#05150f] border-b border-amber-200/10"
  >
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
      <div className="lg:col-span-5 space-y-5">
        <div className="text-xs font-semibold tracking-wider text-amber-300">From Njure Tech</div>
        <h2
          id="scribble-it-heading"
          className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight [text-wrap:balance]"
        >
          SCRIBBLE-IT: enterprise IT management, open to everyone
        </h2>
        <p className="text-base text-slate-300 leading-relaxed">
          One platform for incidents, service requests, change approvals, assets and access management,
          built for IT teams that want to own their tools.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <a
            href="https://scribbleit.njuregroup.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-red-700 hover:bg-red-600 rounded-lg shadow-lg shadow-red-950/30 transition-colors whitespace-nowrap"
          >
            <span>Explore SCRIBBLE-IT</span>
            <ArrowRight className="w-4 h-4" />
          </a>
          <a
            href="https://github.com/neerejsuresan-njuretech/Scribble-IT-Test"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-amber-100 hover:text-white bg-white/5 hover:bg-white/10 border border-amber-200/20 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>View source code</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      <ul className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8">
        {POINTS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-4">
            <Icon className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold text-white">{title}</h3>
              <p className="mt-1 text-sm text-slate-300 leading-relaxed">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>

    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 md:mt-20">
      <article className="grid lg:grid-cols-12 rounded-2xl overflow-hidden bg-[#0b261d] border border-amber-200/15 shadow-xl">
        <img
          src="/ventures/kadalas.webp"
          alt="Kadalas: free PDF and photo tools, nothing is uploaded"
          width={960}
          height={504}
          loading="lazy"
          decoding="async"
          className="lg:col-span-5 w-full h-full object-cover object-left"
        />
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight [text-wrap:balance]">
            Kadalas: PDF and photo tools that keep your files with you
          </h2>
          <p className="mt-3 text-base text-slate-300 leading-relaxed max-w-2xl">
            Merge, compress, sign and convert PDFs, or prepare a form photo. All 31 tools are free and work inside
            your browser, so nothing is uploaded. The name is Malayalam for paper.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row">
            <a
              href="https://kadalas.njuregroup.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-red-700 hover:bg-red-600 rounded-lg shadow-lg shadow-red-950/30 transition-colors whitespace-nowrap"
            >
              <span>Open Kadalas</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </article>
    </div>
  </section>
);

export default ScribbleItFeature;
