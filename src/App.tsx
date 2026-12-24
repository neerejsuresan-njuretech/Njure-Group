/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { KeralaBackground } from './components/KeralaBackground';
import { ChristmasAtmosphere } from './components/ChristmasAtmosphere';
import { RouteSEO } from './components/RouteSEO';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { VerticalsPage } from './pages/VerticalsPage';
import { VisionPage } from './pages/VisionPage';
import { CareersPage } from './pages/CareersPage';
import { ContactPage } from './pages/ContactPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { getSeasonalGreeting } from './lib/season';

export default function App() {
  const isFestive = getSeasonalGreeting() !== null;

  return (
    <Router>
      <RouteSEO />
      <div className="min-h-screen bg-[#061812] text-slate-100 flex flex-col font-sans selection:bg-red-700/40 selection:text-amber-100 relative">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-amber-300 focus:text-[#061812] focus:font-semibold"
        >
          Skip to content
        </a>

        {/* Visible Animated Kerala Cultural Neon Background (Christmas Edition) */}
        <KeralaBackground />

        {/* Star lanterns and snowfall, shown only in the festive season */}
        {isFestive && <ChristmasAtmosphere />}

        {/* Persistent Multi-Page Navigation */}
        <Navbar />

        {/* Dynamic Route View */}
        <main id="main-content" tabIndex={-1} className="focus:outline-none flex-grow relative z-10">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/verticals" element={<VerticalsPage />} />
            <Route path="/vision" element={<VisionPage />} />
            <Route path="/careers" element={<CareersPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>

        {/* Corporate Footer */}
        <Footer />
      </div>
    </Router>
  );
}
