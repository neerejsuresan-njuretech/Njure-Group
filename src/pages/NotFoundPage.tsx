import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export const NotFoundPage: React.FC = () => (
  <div className="bg-transparent bg-corporate-canvas py-24 md:py-32">
    <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center space-y-6">
      <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight">Page not found</h1>
      <p className="text-lg text-slate-200/90 leading-relaxed">
        The page you asked for doesn&apos;t exist or has moved.
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-red-700 hover:bg-red-600 rounded-lg transition-colors"
        >
          <span>Go to the home page</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          to="/contact/"
          className="px-6 py-3 text-sm font-medium text-amber-100 hover:text-white bg-white/5 hover:bg-white/10 border border-amber-200/20 rounded-lg transition-colors"
        >
          Contact us
        </Link>
      </div>
    </div>
  </div>
);

export default NotFoundPage;
