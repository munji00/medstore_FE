import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react';

const SUPPORT_PHONE = import.meta.env.VITE_SUPPORT_PHONE || '1800 103 5572';
const SUPPORT_PHONE_HREF = `tel:${SUPPORT_PHONE.replace(/[^+\d]/g, '')}`;
const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || 'support@sidherbspharma.com';

interface FooterSection {
  id: string;
  title: string;
  content: React.ReactNode;
}

export const Footer: React.FC = () => {
  const [openSection, setOpenSection] = useState<string | null>('shop');

  const toggleSection = (id: string) => {
    setOpenSection((prev) => (prev === id ? null : id));
  };

  const sections: FooterSection[] = [
    {
      id: 'shop',
      title: 'Shop',
      content: (
        <ul className="space-y-2.5 text-sm text-emerald-100/90">
          <li>
            <Link to="/" className="hover:text-white hover:underline transition-colors">
              All Products
            </Link>
          </li>
          <li>
            <Link to="/orders" className="hover:text-white hover:underline transition-colors">
              Track Order
            </Link>
          </li>
          <li>
            <Link to="/account" className="hover:text-white hover:underline transition-colors">
              My Account
            </Link>
          </li>
        </ul>
      )
    },
    {
      id: 'about',
      title: 'About SidHerbs',
      content: (
        <ul className="space-y-2.5 text-sm text-emerald-100/90">
          <li>
            <Link to="/about" className="hover:text-white hover:underline transition-colors">
              About Us
            </Link>
          </li>
          <li>
            <Link to="/contact" className="hover:text-white hover:underline transition-colors">
              Contact Us
            </Link>
          </li>
          <li>
            <Link to="/licence" className="hover:text-white hover:underline transition-colors">
              Licence Info
            </Link>
          </li>
        </ul>
      )
    },
    {
      id: 'lab',
      title: 'Lab Reports & Safety',
      content: (
        <div className="space-y-2.5 text-sm text-emerald-100/90 leading-relaxed">
          <p className="text-xs leading-relaxed">
            Every batch is lab-screened for heavy metals, microbial safety, and FSSAI &amp; Ayush standards.
          </p>
          <div className="inline-flex items-center gap-1.5 text-xs text-amber-300 font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>100% Authentic Herbal</span>
          </div>
        </div>
      )
    },
    {
      id: 'help',
      title: 'Need Help?',
      content: (
        <ul className="space-y-2.5 text-sm text-emerald-100/90">
          <li>
            <Link to="/terms" className="hover:text-white hover:underline transition-colors">
              Terms &amp; Conditions
            </Link>
          </li>
          <li>
            <Link to="/privacy" className="hover:text-white hover:underline transition-colors">
              Privacy Policy
            </Link>
          </li>
          <li>
            <Link to="/disclaimer" className="hover:text-white hover:underline transition-colors">
              Medical Disclaimer
            </Link>
          </li>
        </ul>
      )
    }
  ];

  return (
    <footer className="bg-[#174E37] text-white mt-8">
      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-4 pb-18 md:pb-8 space-y-6">
        {/* Top Row: Brand Badge, Contact Pills & Socials */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2">
          <div className="space-y-2">
            <div className="inline-flex items-center bg-white px-3 py-1.5 rounded-lg shadow-2xs">
              <img src="/SidHerbs.png" alt="SidHerbsPharma" className="h-7 w-auto object-contain" />
            </div>
            <p className="text-xs text-emerald-100/85 max-w-md leading-relaxed">
              Natural Ayurvedic &amp; herbal wellness formulations crafted with standardized botanical extracts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={SUPPORT_PHONE_HREF}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{SUPPORT_PHONE}</span>
            </a>

            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{SUPPORT_EMAIL}</span>
            </a>

            <div className="flex items-center gap-2 pl-1">
              <a
                href="https://www.instagram.com/sidherbspharma?avpt=MWMyemtnMncyc2N6cg=="
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                title="Instagram"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-amber-300 hover:text-gray-950 border border-white/15 flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/share/1Dbdh3mUyQ/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                title="Facebook"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-amber-300 hover:text-gray-950 border border-white/15 flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M13.5 21v-7.2h2.4l.4-2.8h-2.8V9.2c0-.8.2-1.4 1.4-1.4h1.5V5.3c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2H8v2.8h2.5V21h3Z" />
                </svg>
              </a>
              <a
                href="https://wa.me/919927848766"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                title="Chat on WhatsApp"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-amber-300 hover:text-gray-950 border border-white/15 flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.33.16 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.84 11.84 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42Zm-8.46 18.31h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.25c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.45-4.44 9.88-9.88 9.88Zm5.42-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.88 1.21 3.08.15.2 2.09 3.2 5.07 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Desktop Equal-Height Aligned Cards */}
        <div className="hidden md:grid md:grid-cols-4 gap-5 items-stretch">
          {sections.map((section) => (
            <div
              key={section.id}
              className="h-full bg-white/6 border border-white/12 rounded-xl p-5 flex flex-col justify-start"
            >
              <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-3.5 pb-2 border-b border-white/12">
                {section.title}
              </h4>
              {section.content}
            </div>
          ))}
        </div>

        {/* Mobile Uniform-Height Openable / Closable Accordions */}
        <div className="md:hidden divide-y divide-white/15 border-y border-white/15">
          {sections.map((section) => {
            const isOpen = openSection === section.id;
            return (
              <div key={section.id}>
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className="w-full h-12 flex items-center justify-between text-left text-xs font-semibold uppercase tracking-wider text-amber-300 cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span>{section.title}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-white/80 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-white/80 shrink-0" />
                  )}
                </button>
                {isOpen && <div className="pb-4 pt-0.5">{section.content}</div>}
              </div>
            );
          })}
        </div>

        {/* Bottom Copyright Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-emerald-100/75 gap-2">
          <p>© 2026 SidHerbsPharma. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
