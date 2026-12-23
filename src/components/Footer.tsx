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
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-amber-300 hover:text-gray-950 border border-white/15 flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-amber-300 hover:text-gray-950 border border-white/15 flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49A2.75 2.75 0 0 0 2.42 7.2 28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.81ZM10 15.2V8.8l5.6 3.2-5.6 3.2Z" />
                </svg>
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-amber-300 hover:text-gray-950 border border-white/15 flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM8.34 18.34H5.67V9.75h2.67v8.59ZM7 8.58a1.55 1.55 0 1 1 0-3.1 1.55 1.55 0 0 1 0 3.1Zm11.34 9.76h-2.66v-4.18c0-1-.02-2.28-1.39-2.28-1.39 0-1.6 1.09-1.6 2.21v4.25h-2.67V9.75h2.56v1.17h.04c.36-.68 1.23-1.39 2.53-1.39 2.7 0 3.19 1.78 3.19 4.09v4.72Z" />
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
