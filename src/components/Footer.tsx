import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#174E37] text-white pt-12 pb-16 px-4 md:px-8 mt-16 border-t border-[#123E2C]">
      <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
        {/* Column 1: About */}
        <div>
          <h4 className="font-semibold text-base mb-3.5 text-emerald-100">About</h4>
          <ul className="space-y-2 text-sm text-gray-200">
            <li>
              <Link to="/about" className="hover:text-white transition-colors">
                About us
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white transition-colors">
                Contact
              </Link>
            </li>
            <li>
              <Link to="/licence" className="hover:text-white transition-colors">
                Licence info
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 2: Orders */}
        <div>
          <h4 className="font-semibold text-base mb-3.5 text-emerald-100">Orders</h4>
          <ul className="space-y-2 text-sm text-gray-200">
            <li>
              <Link to="/orders" className="hover:text-white transition-colors">
                Track order
              </Link>
            </li>
            <li>
              <Link to="/returns" className="hover:text-white transition-colors">
                Return policy
              </Link>
            </li>
            <li>
              <Link to="/shipping" className="hover:text-white transition-colors">
                Shipping policy
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 3: Policies */}
        <div>
          <h4 className="font-semibold text-base mb-3.5 text-emerald-100">Policies</h4>
          <ul className="space-y-2 text-sm text-gray-200">
            <li>
              <Link to="/terms" className="hover:text-white transition-colors">
                Terms
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-white transition-colors">
                Privacy
              </Link>
            </li>
            <li>
              <Link to="/disclaimer" className="hover:text-white transition-colors">
                Disclaimer
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 4: Secure payments */}
        <div>
          <h4 className="font-semibold text-base mb-3.5 text-emerald-100">Secure payments</h4>
          <p className="text-sm text-gray-200 leading-relaxed">
            UPI · Cards · Netbanking · COD
          </p>
          <div className="mt-4 pt-4 border-t border-emerald-800/60 text-xs text-emerald-200/80">
            MedStore Health Technologies Pvt. Ltd.<br />
            Drug Licence: DL-KA-BNG-2024-009182
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 border-t border-emerald-800/80 flex flex-col md:flex-row items-center justify-between text-xs text-emerald-200/70 gap-2">
        <p>© 2026 MedStore. All rights reserved.</p>
        <p>Built strictly according to official MedStore specifications & wireframes.</p>
      </div>
    </footer>
  );
};
