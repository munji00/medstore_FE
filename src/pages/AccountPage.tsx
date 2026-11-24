import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Package,
  Truck,
  RotateCcw,
  Phone,
  Mail,
  HelpCircle,
  ShieldCheck,
  MapPin,
  ChevronRight,
  LogOut,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { getCurrentUser, clearAuthToken, api, setAuthToken, setCurrentUser } from '../lib/api';

export const AccountPage: React.FC = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [mobileNumber, setMobileNumber] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);

  useEffect(() => {
    const existing = getCurrentUser();
    if (existing) {
      setUser(existing);
      loadAddresses();
    }
  }, []);

  const loadAddresses = async () => {
    try {
      const res = await api.getAddresses();
      if (res.success && res.data) {
        setSavedAddresses(res.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileNumber.trim() || mobileNumber.replace(/\D/g, '').length < 10) {
      setMessage('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    setMessage(null);
    try {
      const res = await api.requestOtp(mobileNumber);
      if (res.success) {
        setOtpSent(true);
        setMessage(`OTP sent to +91 ${mobileNumber.slice(-10)} (Dev OTP: 123456)`);
      }
    } catch (err: any) {
      setMessage(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await api.verifyOtp(mobileNumber, otp);
      if (res.success && res.data) {
        setAuthToken(res.data.token);
        setCurrentUser(res.data.user);
        setUser(res.data.user);
        setOtpSent(false);
        setMessage('Successfully logged in!');
        loadAddresses();
      }
    } catch (err: any) {
      setMessage(err.message || 'Invalid OTP. Please try 123456');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    clearAuthToken();
    setUser(null);
    setSavedAddresses([]);
    setMessage('Logged out successfully.');
  };

  return (
    <div className="min-h-[80vh] bg-[#E6ECE4] px-4 md:px-8 py-6 md:py-10 pb-24 md:pb-12">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* User Profile Header Card */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-5 md:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#174E37] text-white flex items-center justify-center font-bold text-xl shadow-xs">
              <User className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-extrabold text-gray-900 tracking-tight">
                {user ? user.name || 'Verified Customer' : 'My Account'}
              </h1>
              <p className="text-xs md:text-sm text-gray-500 mt-0.5">
                {user ? user.mobile || 'Account Active' : 'Sign in to access saved addresses and track orders'}
              </p>
            </div>
          </div>

          {user && (
            <button
              onClick={handleLogout}
              className="self-start sm:self-auto flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          )}
        </div>

        {/* Message banner */}
        {message && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold px-4 py-3 rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {/* Login Box if not authenticated */}
        {!user && (
          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 md:p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <Phone className="w-4 h-4 text-[#174E37]" />
              <span>Sign in with Mobile OTP</span>
            </div>

            {!otpSent ? (
              <form onSubmit={handleRequestOtp} className="flex flex-col sm:flex-row gap-3 max-w-md">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 10-digit mobile"
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 pl-11 pr-3 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#174E37] focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#174E37] hover:bg-[#123E2C] text-white px-5 py-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shadow-xs"
                >
                  {loading ? 'Sending...' : 'Send OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="flex flex-col sm:flex-row gap-3 max-w-md">
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP (123456)"
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-3 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#174E37] focus:bg-white tracking-widest text-center font-bold"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#174E37] hover:bg-[#123E2C] text-white px-5 py-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shadow-xs"
                >
                  {loading ? 'Verifying...' : 'Verify & Sign In'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* 2-Column Grid: Left (Orders, Addresses) & Right (Help, Support, Quality) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          
          {/* Card 1: My Orders */}
          <Link
            to="/orders"
            className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs hover:border-[#174E37]/50 hover:shadow-md transition-all group flex items-start justify-between"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#174E37] flex items-center justify-center flex-shrink-0 group-hover:bg-[#174E37] group-hover:text-white transition-colors">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900 group-hover:text-[#174E37] transition-colors">
                  My Orders
                </h2>
                <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                  Track active shipments, view past medicine deliveries, and download GST tax invoices.
                </p>
                <div className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#174E37]">
                  <span>View all orders</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          </Link>

          {/* Card 2: Saved Addresses */}
          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs space-y-3">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#174E37] flex items-center justify-center flex-shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h2 className="text-base font-bold text-gray-900">Delivery Addresses</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Manage doorstep delivery addresses for express medicine dispatch.
                </p>
              </div>
            </div>

            {savedAddresses.length > 0 ? (
              <div className="space-y-2 pt-1">
                {savedAddresses.slice(0, 2).map((addr, idx) => (
                  <div key={addr.id || idx} className="p-2.5 rounded-lg bg-gray-50 border border-gray-100 text-xs">
                    <div className="font-bold text-gray-900">{addr.name} · {addr.pincode}</div>
                    <div className="text-gray-500 truncate">{addr.addressLine1}, {addr.city}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-gray-500 italic pt-1">
                No saved addresses yet. Addresses are saved automatically when ordering.
              </div>
            )}
          </div>

          {/* Card 3: Customer Support & Contact */}
          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#174E37] flex items-center justify-center flex-shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">Customer Support</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Have questions about your medicines or order status?
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                <div className="text-gray-400 font-semibold mb-1">Pharmacist Helpline</div>
                <div className="font-bold text-gray-900 text-sm">1800-MED-STORE</div>
                <div className="text-[11px] text-gray-500 mt-0.5">9:00 AM – 9:00 PM (Toll Free)</div>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                <div className="text-gray-400 font-semibold mb-1">Email Support</div>
                <div className="font-bold text-[#174E37] text-sm">support@medstore.in</div>
                <div className="text-[11px] text-gray-500 mt-0.5">Guaranteed reply in 2 hours</div>
              </div>
            </div>
          </div>

          {/* Card 4: Returns & Pharmacy Authenticity */}
          <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs space-y-3">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#174E37] flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">Authenticity Guarantee</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  100% genuine medicines with direct manufacturer sourcing.
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-gray-600 pt-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span>Drug Licence: DL-KA-BNG-2024-009182</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span>Cold-chain temperature-controlled transit</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span>7-Day easy returns & instant UPI refunds</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
