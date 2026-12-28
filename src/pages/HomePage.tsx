import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Heart,
  MapPin,
  Briefcase,
  Handshake,
  Globe2,
} from 'lucide-react';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { FAQ } from '../components/FAQ';
import { ScribbleItFeature } from '../components/ScribbleItFeature';
import { Journey } from '../components/Journey';
import { EntertainmentsFeature } from '../components/EntertainmentsFeature';

export const HomePage: React.FC = () => {
  return (
    <div>

      <Journey />

      <EntertainmentsFeature />

      {/* GLOBAL IMPACT STATISTICS SECTION WITH ANIMATED COUNTERS */}
      <section className="py-20 md:py-28 bg-[#05150f] border-b border-amber-200/10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,rgba(245,158,11,0.08),transparent)]"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-16">

          {/* Section Heading */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 max-w-4xl">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-300 mb-2">
                <Globe2 className="w-3.5 h-3.5" />
                <span>Operational Scale &amp; Footprint</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight [text-wrap:balance]">
                Our Global Impact
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Measurable outcomes delivered across enterprise IT software deployments, cultural handloom
                preservation, and grassroots community empowerment.
              </p>
            </div>

            <div className="text-xs text-slate-400 shrink-0">
              Figures from Njure Tech, Vastrathalam, Dozo and B+ Energies
            </div>
          </div>

          {/* 4 Animated Metric Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">

            {/* Metric 1: Projects Completed */}
            <div className="p-7 rounded-2xl bg-[#0b261d] border border-amber-200/15 hover:border-amber-300/30 transition-all space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/20 text-amber-300">
                  <Briefcase className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono-numbers text-amber-200/90">
                  Delivered
                </span>
              </div>

              <div>
                <div className="text-3xl sm:text-4xl font-extrabold text-white font-mono-numbers">
                  <AnimatedCounter end={180} suffix="+" duration={2000} />
                </div>
                <div className="text-sm font-semibold text-slate-100 mt-1">
                  Projects Completed
                </div>
              </div>

              <p className="text-xs text-slate-300/80 leading-relaxed pt-2 border-t border-white/5">
                Enterprise ITSM workflow suites, voice AI deployments, handloom lines, and engineering prototypes.
              </p>
            </div>

            {/* Metric 2: Partnerships Formed */}
            <div className="p-7 rounded-2xl bg-[#0b261d] border border-amber-200/15 hover:border-amber-300/30 transition-all space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-red-600/15 border border-red-400/25 text-rose-300">
                  <Handshake className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono-numbers text-rose-200/90">
                  Collaborative
                </span>
              </div>

              <div>
                <div className="text-3xl sm:text-4xl font-extrabold text-white font-mono-numbers">
                  <AnimatedCounter end={48} suffix="+" duration={1800} />
                </div>
                <div className="text-sm font-semibold text-slate-100 mt-1">
                  Partnerships Formed
                </div>
              </div>

              <p className="text-xs text-slate-300/80 leading-relaxed pt-2 border-t border-white/5">
                Weaver cooperatives, enterprise cloud clients, institutional suppliers, and community associations.
              </p>
            </div>

            {/* Metric 3: Communities Reached */}
            <div className="p-7 rounded-2xl bg-[#0b261d] border border-amber-200/15 hover:border-amber-300/30 transition-all space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-400/25 text-emerald-300">
                  <MapPin className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono-numbers text-emerald-200/90">
                  Regional Reach
                </span>
              </div>

              <div>
                <div className="text-3xl sm:text-4xl font-extrabold text-white font-mono-numbers">
                  <AnimatedCounter end={26} suffix="+" duration={1600} />
                </div>
                <div className="text-sm font-semibold text-slate-100 mt-1">
                  Communities Reached
                </div>
              </div>

              <p className="text-xs text-slate-300/80 leading-relaxed pt-2 border-t border-white/5">
                Towns, handloom belts across Kerala, and diaspora distribution destinations globally.
              </p>
            </div>

            {/* Metric 4: Lives & Livelihoods Empowered */}
            <div className="p-7 rounded-2xl bg-[#0b261d] border border-amber-200/15 hover:border-amber-300/30 transition-all space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-rose-500/12 border border-rose-400/25 text-rose-300">
                  <Heart className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono-numbers text-rose-200/90">
                  Human Impact
                </span>
              </div>

              <div>
                <div className="text-3xl sm:text-4xl font-extrabold text-white font-mono-numbers">
                  <AnimatedCounter end={3850} suffix="+" duration={2200} />
                </div>
                <div className="text-sm font-semibold text-slate-100 mt-1">
                  Artisan &amp; Trade Lives
                </div>
              </div>

              <p className="text-xs text-slate-300/80 leading-relaxed pt-2 border-t border-white/5">
                Master weavers receiving fair direct wages, trade specialists with steady work, and tech engineers.
              </p>
            </div>

          </div>

          {/* Adjoining Contextual Statement */}
          <div className="p-6 rounded-2xl bg-[#0b261d]/60 border border-amber-200/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-200">
            <span>
              All initiatives are audited under our internal ethical governance charter, guaranteeing transparent margins and direct worker welfare.
            </span>
            <Link to="/vision/" className="text-amber-300 hover:text-amber-200 font-semibold whitespace-nowrap inline-flex items-center gap-1">
              <span>Read our ESG charter</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>
      </section>

      <ScribbleItFeature />

      {/* FREQUENTLY ASKED QUESTIONS SECTION */}
      <FAQ />

      {/* Emotional Thesis & Closing Dialogue CTA */}
      <section data-station="5" className="relative min-h-svh flex items-center py-24">
        <div aria-hidden="true" className="journey-shade journey-shade-centre" />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">

          <div className="text-xs font-semibold tracking-wider text-amber-300">
            Our Human Promise
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight [text-wrap:balance]">
            &ldquo;Technology is only as noble as the human hands it strengthens.&rdquo;
          </h2>

          <p className="text-base sm:text-lg text-slate-100 max-w-2xl mx-auto leading-relaxed">
            We reject the notion of cold, impersonal conglomerate expansion. At Njure Group, every line
            of code we deploy, every saree we send to a family across the globe, every helper we match
            in a neighborhood, every clean engine we prototype, and every game we share is designed to preserve human dignity,
            lighten household burdens, and elevate community pride.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/about/"
              className="px-6 py-3 text-sm font-semibold text-white bg-red-700 hover:bg-red-600 rounded-lg shadow-lg shadow-red-950/30 transition-colors whitespace-nowrap"
            >
              Discover Our Roots in Kozhikode
            </Link>
            <Link
              to="/careers/"
              className="px-6 py-3 text-sm font-medium text-amber-50 bg-black/45 hover:bg-black/65 border border-amber-100/30 rounded-lg transition-colors whitespace-nowrap"
            >
              Careers at Njure
            </Link>
            <Link
              to="/contact/"
              className="px-6 py-3 text-sm font-medium text-amber-50 bg-black/45 hover:bg-black/65 border border-amber-100/30 rounded-lg transition-colors whitespace-nowrap"
            >
              Initiate Corporate Dialogue
            </Link>
          </div>

        </div>
      </section>

    </div>
  );
};

export default HomePage;
