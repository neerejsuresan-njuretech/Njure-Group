import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, Mail, Phone, Building, Send, CheckCircle2, ExternalLink, ShieldCheck, Heart } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialVertical = searchParams.get('vertical') || searchParams.get('subject') || 'General Partnership';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    organization: '',
    vertical: initialVertical,
    message: ''
  });

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [mailtoLink, setMailtoLink] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (searchParams.get('vertical')) {
      setFormData(prev => ({ ...prev, vertical: searchParams.get('vertical')! }));
    }
  }, [searchParams]);

  const validate = () => {
    const errs: { [key: string]: string } = {};
    if (!formData.name.trim()) errs.name = 'Full name is required';
    if (!formData.email.trim()) {
      errs.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = 'Please provide a valid email address';
    }
    if (!formData.message.trim()) {
      errs.message = 'Please provide message details';
    } else if (formData.message.trim().length < 15) {
      errs.message = 'Message must be at least 15 characters';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);

    const recipient = 'info@njuregroup.in';
    const subject = `[Njure Group Corporate Inquiry] ${formData.vertical} - ${formData.name}`;
    const body = `Njure Group Corporate Inquiry
==================================================
From: ${formData.name}
Email: ${formData.email}
${formData.organization ? `Organization: ${formData.organization}\n` : ''}Vertical / Matter of Focus: ${formData.vertical}

Inquiry Message:
${formData.message}
==================================================
Submitted via Njure Group Corporate Communications Desk
Headquarters: Vattoli Bazar, Balussery, Kozhikode, Kerala - 673612
Official Inquiries: info@njuregroup.in | +91 8281877050`;

    const url = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setMailtoLink(url);

    try {
      const link = document.createElement('a');
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {}

    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
    }, 400);
  };

  const handleCopy = () => {
    const text = `From: ${formData.name}\nEmail: ${formData.email}\n${formData.organization ? `Organization: ${formData.organization}\n` : ''}Vertical: ${formData.vertical}\n\nMessage:\n${formData.message}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      organization: '',
      vertical: 'General Partnership',
      message: ''
    });
    setErrors({});
    setIsSubmitted(false);
    setCopied(false);
  };

  return (
    <div className="bg-transparent bg-corporate-canvas py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Header */}
        <div className="max-w-3xl space-y-4">
          <div className="text-xs font-semibold tracking-wider text-amber-300">
            Corporate Communications
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight [text-wrap:balance]">
            Partner With Us. Connect with Leadership.
          </h1>
          <p className="text-lg text-slate-200/90 leading-relaxed">
            Whether exploring joint ventures, institutional investments, technology pilots, or community
            handloom partnerships, our corporate desk in Kozhikode welcomes your dialogue.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">

          {/* Left Column: Headquarters Details & Official Logo Resource */}
          <div className="lg:col-span-5 space-y-6">

            {/* Headquarters Card */}
            <div className="p-8 rounded-2xl bg-[#0b261d] border border-amber-200/15 space-y-6 shadow-xl">
              <div className="flex items-center gap-3 text-amber-300">
                <Building className="w-6 h-6" />
                <span className="text-sm font-semibold tracking-wider text-white">
                  Corporate Command &amp; Registry
                </span>
              </div>

              <div className="space-y-4 text-sm text-slate-200">
                <div>
                  <div className="text-xs text-amber-200/75 tracking-wider mb-1">
                    Physical Headquarters
                  </div>
                  <p className="text-white font-medium text-base leading-snug">
                    Njure Group Corporate Headquarters
                  </p>
                  <p className="mt-1 text-slate-300 leading-relaxed">
                    Vattoli Bazar, Balussery, Kozhikode,
                    <br />
                    Kerala, India — PIN 673612
                  </p>
                </div>

                <div className="pt-4 border-t border-amber-200/10">
                  <div className="text-xs text-amber-200/75 tracking-wider mb-1">
                    Direct Corporate Email
                  </div>
                  <a
                    href="mailto:info@njuregroup.in"
                    className="text-white hover:text-amber-300 transition-colors font-medium text-base"
                  >
                    info@njuregroup.in
                  </a>
                </div>

                <div className="pt-4 border-t border-amber-200/10">
                  <div className="text-xs text-amber-200/75 tracking-wider mb-1">
                    Telephone &amp; Corporate Desk
                  </div>
                  <a
                    href="tel:+918281877050"
                    className="text-white hover:text-amber-300 transition-colors font-medium font-mono-numbers text-base"
                  >
                    +91 8281877050
                  </a>
                </div>

                <div className="pt-4 border-t border-amber-200/10 space-y-2">
                  <div className="text-xs text-amber-200/75 tracking-wider">
                    Subsidiary Web Portals
                  </div>
                  <div className="flex flex-col gap-1.5 text-xs">
                    <a
                      href="https://tech.njuregroup.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200"
                    >
                      <span>tech.njuregroup.in (IT &amp; Voice AI)</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href="https://vastrathalam.njuregroup.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200"
                    >
                      <span>vastrathalam.njuregroup.in (Kerala Handlooms)</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>

              {/* Map Directions Link */}
              <div className="pt-2">
                <a
                  href="https://maps.google.com/?q=Vattoli+Bazar,+Balussery,+Kozhikode,+Kerala+673612"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-white/5 hover:bg-white/10 border border-amber-200/15 hover:border-amber-200/30 rounded-lg transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>Locate Vattoli Bazar on Google Maps</span>
                </a>
              </div>
            </div>

            {/* Corporate Assurance Card */}
            <div className="p-6 rounded-2xl bg-[#0e3024] border border-amber-200/20 space-y-3 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-400/20 text-amber-300">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Corporate Assurance &amp; Governance
                  </h4>
                  <p className="text-xs text-slate-300">
                    Direct executive responsiveness
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">
                All communications submitted through our corporate portal are reviewed with strict confidentiality by the leadership committee within 24 to 48 business hours.
              </p>
            </div>

          </div>

          {/* Right Column: Contact Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="p-8 md:p-10 rounded-2xl bg-[#0b261d] border border-amber-200/15 shadow-xl">
              
              {isSubmitted ? (
                <div className="py-10 flex flex-col items-center text-center space-y-4">
                  <div className="p-4 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <h3 className="text-2xl font-bold text-white">
                    One more step: send the email
                  </h3>
                  <p className="text-sm text-slate-200 max-w-md leading-relaxed">
                    Thank you, <strong className="text-white">{formData.name}</strong>. We&apos;ve prepared your message about{' '}
                    <span className="text-amber-300 font-medium">{formData.vertical}</span> in your email app. It reaches us only after you press Send there. If no app opened, copy the text and email it to us.
                  </p>

                  <div className="p-4 rounded-xl bg-white/[0.04] border border-amber-200/15 w-full max-w-md text-left text-xs text-slate-300 space-y-1.5">
                    <div className="text-slate-400 font-mono text-[11px] uppercase">Destination</div>
                    <div className="text-white font-medium">info@njuregroup.in</div>
                    <div className="text-slate-400 font-mono text-[11px] uppercase pt-1">Subject</div>
                    <div className="text-amber-200 truncate">[Njure Group Corporate Inquiry] {formData.vertical} - {formData.name}</div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 w-full max-w-md">
                    {mailtoLink && (
                      <a
                        href={mailtoLink}
                        className="w-full sm:w-1/2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-600 rounded-lg shadow-lg transition-colors"
                      >
                        <Mail className="w-4 h-4" />
                        <span>Open Email App</span>
                      </a>
                    )}
                    <button
                      onClick={handleCopy}
                      className="w-full sm:w-1/2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-slate-200 hover:text-white bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors cursor-pointer"
                    >
                      {copied ? 'Copied to Clipboard!' : 'Copy Inquiry Text'}
                    </button>
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={resetForm}
                      className="text-xs text-slate-400 hover:text-slate-200 underline cursor-pointer"
                    >
                      Submit Another Inquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div>
                    <h3 className="text-xl font-bold text-white">
                      Direct Executive Inquiry
                    </h3>
                    <p className="text-xs text-slate-300 mt-1">
                      All corporate submissions are treated with complete confidentiality.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="name" className="block text-xs font-medium tracking-wider text-slate-300 mb-1.5">
                      Your Full Name <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="name"
                      autoComplete="name"
                      aria-required="true"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'name-error' : undefined}
                      type="text"
                      value={formData.name}
                      onChange={(e) => {
                        setFormData({ ...formData, name: e.target.value });
                        if (errors.name) setErrors({ ...errors, name: '' });
                      }}
                      placeholder="e.g. Neerej Suresan"
                      className={`w-full px-4 py-3 rounded-lg bg-[#061812] border text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 transition-colors ${
                        errors.name ? 'border-rose-500' : 'border-amber-200/20'
                      }`}
                    />
                    {errors.name && (
                      <p id="name-error" role="alert" className="text-xs text-rose-400 mt-1">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-xs font-medium tracking-wider text-slate-300 mb-1.5">
                      Email Address <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="email"
                      autoComplete="email"
                      aria-required="true"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'email-error' : undefined}
                      type="email"
                      value={formData.email}
                      onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        if (errors.email) setErrors({ ...errors, email: '' });
                      }}
                      placeholder="name@organization.com"
                      className={`w-full px-4 py-3 rounded-lg bg-[#061812] border text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 transition-colors ${
                        errors.email ? 'border-rose-500' : 'border-amber-200/20'
                      }`}
                    />
                    {errors.email && (
                      <p id="email-error" role="alert" className="text-xs text-rose-400 mt-1">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="org" className="block text-xs font-medium tracking-wider text-slate-300 mb-1.5">
                      Organization / Company (Optional)
                    </label>
                    <input
                      id="org"
                      autoComplete="organization"
                      type="text"
                      value={formData.organization}
                      onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                      placeholder="Organization or Venture Name"
                      className="w-full px-4 py-3 rounded-lg bg-[#061812] border border-amber-200/20 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>

                  <div>
                    <label htmlFor="vertical" className="block text-xs font-medium tracking-wider text-slate-300 mb-1.5">
                      Vertical / Matter of Focus
                    </label>
                    <select
                      id="vertical"
                      value={formData.vertical}
                      onChange={(e) => setFormData({ ...formData, vertical: e.target.value })}
                      className="w-full px-4 py-3 rounded-lg bg-[#061812] border border-amber-200/20 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      <option value="General Partnership">General Partnership &amp; Executive Desk</option>
                      <option value="Njure Tech">Njure Tech (ITSM, Kadalas &amp; Voice AI)</option>
                      <option value="Vastrathalam">Vastrathalam (Kerala Handlooms &amp; Sourcing)</option>
                      <option value="Dozo">Dozo (Rentals &amp; Local Helpers)</option>
                      <option value="B+ Energies">B+ Energies (Hybrid Two-Wheeler R&amp;D)</option>
                      <option value="Njure Entertainments">Njure Entertainments (Games)</option>
                      <option value="Institutional Governance">Institutional Governance &amp; ESG</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="message" className="block text-xs font-medium tracking-wider text-slate-300 mb-1.5">
                      Detailed Inquiries <span className="text-rose-400">*</span>
                    </label>
                    <textarea
                      id="message"
                      aria-required="true"
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'message-error' : undefined}
                      rows={4}
                      value={formData.message}
                      onChange={(e) => {
                        setFormData({ ...formData, message: e.target.value });
                        if (errors.message) setErrors({ ...errors, message: '' });
                      }}
                      placeholder="Outline collaboration opportunities, technical trials, or institutional inquiries..."
                      className={`w-full px-4 py-3 rounded-lg bg-[#061812] border text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 transition-colors ${
                        errors.message ? 'border-rose-500' : 'border-amber-200/20'
                      }`}
                    />
                    {errors.message && (
                      <p id="message-error" role="alert" className="text-xs text-rose-400 mt-1">{errors.message}</p>
                    )}
                  </div>

                  <div className="pt-2 space-y-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-red-700 hover:bg-red-600 disabled:bg-red-900 rounded-lg shadow-lg shadow-red-950/35 transition-all cursor-pointer"
                    >
                      {isSubmitting ? (
                        <span>Preparing Email...</span>
                      ) : (
                        <>
                          <span>Continue in Email App</span>
                          <Send className="w-4 h-4" />
                        </>
                      )}
                    </button>
                    <p className="text-[11px] text-center text-slate-400">
                      This opens your email app with the message ready to send to <strong className="text-slate-200">info@njuregroup.in</strong>.
                    </p>
                  </div>
                </form>
              )}

            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default ContactPage;
