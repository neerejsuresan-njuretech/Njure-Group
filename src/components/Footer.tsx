import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, ExternalLink, MapPin, Mail, Phone } from 'lucide-react';
import { NjureEmblem } from './Logo';
import { useSeason } from '../lib/useSeason';
import { VERTICALS } from '../data/verticals';

export const Footer: React.FC = () => {
  const greeting = useSeason();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#04120d] text-slate-300 border-t border-amber-200/15 pt-16 pb-12 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Main Footer Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-amber-200/10">

          {/* Brand & Purpose Column */}
          <div className="md:col-span-5 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <NjureEmblem size={44} className="group-hover:scale-105 transition-transform" />
              <div>
                <span className="text-xl font-bold tracking-tight text-white font-sans block leading-none">
                  Njure Group
                </span>
                <span className="font-script text-base text-amber-200/90 tracking-wide mt-1 block">
                  The Blueprint for a Bolder World
                </span>
              </div>
            </Link>

            <p className="text-sm text-slate-300 max-w-sm leading-relaxed pt-2">
              A diversified corporate ecosystem founded on human conviction, engineering rigor,
              and community dignity. Bridging world-class enterprise software with living cultural
              traditions, everyday local services, sustainable clean mobility and play.
            </p>

            <div className="pt-2 text-xs text-slate-300/90 space-y-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Vattoli Bazar, Balussery, Kozhikode, Kerala — 673612</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <a href="mailto:info@njuregroup.in" className="hover:text-amber-200 transition-colors">
                  info@njuregroup.in
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <a href="tel:+918281877050" className="hover:text-amber-200 transition-colors font-mono-numbers">
                  +91 8281877050
                </a>
              </div>
            </div>
          </div>

          {/* Multi-Page Navigation Column */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold tracking-wider text-amber-200">
              Corporate Directory
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-amber-200 transition-colors">
                  Overview &amp; Home
                </Link>
              </li>
              <li>
                <Link to="/about/" className="hover:text-amber-200 transition-colors">
                  Our Story &amp; Roots
                </Link>
              </li>
              <li>
                <Link to="/verticals/" className="hover:text-amber-200 transition-colors">
                  Operating Ecosystem
                </Link>
              </li>
              <li>
                <Link to="/vision/" className="hover:text-amber-200 transition-colors">
                  Vision &amp; Governance
                </Link>
              </li>
              <li>
                <Link to="/careers/" className="hover:text-amber-200 transition-colors">
                  Careers &amp; Life at Njure
                </Link>
              </li>
              <li>
                <Link to="/contact/" className="hover:text-amber-200 transition-colors">
                  Corporate Inquiries
                </Link>
              </li>
            </ul>
          </div>

          {/* Ventures and everything they have open */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-semibold tracking-wider text-amber-200">
              Our Ventures
            </h4>
            <ul className="space-y-3 text-sm">
              {VERTICALS.map((v) => (
                <li key={v.id} className="p-3 rounded-lg bg-[#0b261d]/70 border border-amber-200/10">
                  <div className="flex items-center justify-between gap-3">
                    {v.externalLink ? (
                      <a
                        href={v.externalLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-amber-200 hover:text-amber-100"
                      >
                        <span>{v.name}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <Link to={`/verticals/#${v.id}`} className="font-medium text-amber-200 hover:text-amber-100">
                        {v.name}
                      </Link>
                    )}
                    <span className="text-xs text-slate-400 text-right">
                      {v.status === 'Operational' ? v.kind : v.status}
                    </span>
                  </div>
                  {v.products && (
                    <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                      {v.products.map((product) => (
                        <li key={product.url}>
                          <a
                            href={product.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block py-1 text-slate-300 hover:text-amber-200 underline decoration-amber-200/30 underline-offset-4"
                          >
                            {product.name.split(/:| with/)[0]}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Sub-Footer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            &copy; {new Date().getFullYear()} Njure Group. All rights reserved. Registered in Kerala, India.
          </div>

          <div className="flex items-center gap-6">
            {greeting && (
              <span className="font-script text-base text-amber-200/90">{greeting.footer}</span>
            )}

            <button
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-amber-200/15 text-amber-100 hover:text-white transition-colors cursor-pointer"
              aria-label="Back to top"
            >
              <span>Top</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
