import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Package,
  Phone,
  ShieldCheck,
  MapPin,
  ChevronRight,
  CheckCircle2,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import { getCurrentUser, api } from '../lib/api';

export const AccountPage: React.FC = () => {
  const [user, setUser] = useState<any>(getCurrentUser());
  const [message, setMessage] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    fullName: '',
    phone: '',
    tag: 'Home' as 'Home' | 'Work' | 'Other',
    addressLine: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: true
  });

  useEffect(() => {
    loadAddresses();
  }, []);

  const loadAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const [addrRes, ordRes] = await Promise.all([
        api.getAddresses().catch(() => ({ success: false, data: [] })),
        api.getOrders().catch(() => ({ success: false, data: [] }))
      ]);

      const merged: any[] = [];
      const seen = new Set<string>();

      const pushUnique = (addr: any) => {
        if (!addr) return;
        const line = String(addr.addressLine || addr.addressLine1 || '').trim();
        const pin = String(addr.pincode || '').trim();
        if (!line || !pin || line === 'Address provided at Shiprocket checkout') return;
        const sig = `${line.toLowerCase()}|${pin}`;
        if (seen.has(sig)) return;
        seen.add(sig);
        merged.push(addr);
      };

      if (addrRes.success && Array.isArray(addrRes.data)) {
        addrRes.data.forEach(pushUnique);
      }

      if (ordRes.success && Array.isArray(ordRes.data)) {
        if (!user && ordRes.data[0]) {
          setUser({
            name: ordRes.data[0].customerName || 'SidHerbs Customer',
            mobile: ordRes.data[0].customerMobile || ''
          });
        }
        ordRes.data.forEach((ord: any) => {
          if (ord?.address) {
            pushUnique({
              id: `order_addr_${ord.orderNumber}`,
              fullName: ord.address.fullName || ord.customerName,
              tag: ord.address.tag || 'Home',
              phone: ord.address.phone || ord.customerMobile,
              addressLine: ord.address.addressLine,
              city: ord.address.city,
              state: ord.address.state,
              pincode: ord.address.pincode,
              fromOrder: true
            });
          }
        });
      }

      setSavedAddresses(merged);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressError(null);
    const digits = newAddress.phone.replace(/\D/g, '');
    if (newAddress.fullName.trim().length < 2) {
      setAddressError('Please enter your full name.');
      return;
    }
    if (digits.length < 10) {
      setAddressError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (newAddress.addressLine.trim().length < 5) {
      setAddressError('Please enter a complete street/house address.');
      return;
    }
    if (newAddress.city.trim().length < 2 || newAddress.state.trim().length < 2) {
      setAddressError('Please enter city and state.');
      return;
    }
    if (!/^\d{6}$/.test(newAddress.pincode.trim())) {
      setAddressError('Please enter a valid 6-digit pincode.');
      return;
    }

    setSavingAddress(true);
    try {
      const res = await api.createAddress({
        fullName: newAddress.fullName.trim(),
        phone: digits.slice(-10),
        tag: newAddress.tag,
        addressLine: newAddress.addressLine.trim(),
        city: newAddress.city.trim(),
        state: newAddress.state.trim(),
        pincode: newAddress.pincode.trim(),
        isDefault: newAddress.isDefault
      });
      if (res.success) {
        setShowAddAddress(false);
        setNewAddress({
          fullName: '',
          phone: '',
          tag: 'Home',
          addressLine: '',
          city: '',
          state: '',
          pincode: '',
          isDefault: true
        });
        setMessage('Delivery address saved.');
        await loadAddresses();
      }
    } catch (err: any) {
      setAddressError(err.message || 'Could not save address.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!id || id.startsWith('order_addr_')) return;
    try {
      await api.deleteAddress(id);
      setSavedAddresses((prev) => prev.filter((a) => a.id !== id));
      setMessage('Address removed.');
    } catch (err: any) {
      setAddressError(err.message || 'Could not delete address.');
    }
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
                {user?.name || 'My Profile'}
              </h1>
              <p className="text-xs md:text-sm text-gray-500 mt-0.5">
                {user?.mobile || 'Manage your orders, delivery addresses & support'}
              </p>
            </div>
          </div>
        </div>

        {/* Message banner */}
        {message && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold px-4 py-3 rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{message}</span>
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
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#174E37] flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h2 className="text-base font-bold text-gray-900">Delivery Addresses</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Saved doorstep delivery addresses for faster checkout.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setAddressError(null);
                  setShowAddAddress((prev) => !prev);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-[#174E37] text-[#174E37] hover:text-white text-xs font-semibold transition-colors shrink-0"
              >
                {showAddAddress ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{showAddAddress ? 'Cancel' : 'Add'}</span>
              </button>
            </div>

            {showAddAddress && (
              <form onSubmit={handleSaveAddress} className="space-y-2.5 pt-2 border-t border-gray-100">
                {addressError && (
                  <p className="text-xs text-red-600 font-medium">{addressError}</p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Full Name *"
                    value={newAddress.fullName}
                    onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#174E37]"
                  />
                  <input
                    type="tel"
                    maxLength={10}
                    placeholder="10-digit Mobile *"
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value.replace(/\D/g, '') })}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#174E37]"
                  />
                </div>
                <input
                  type="text"
                  placeholder="House / Street / Locality *"
                  value={newAddress.addressLine}
                  onChange={(e) => setNewAddress({ ...newAddress, addressLine: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#174E37]"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="City *"
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#174E37]"
                  />
                  <input
                    type="text"
                    placeholder="State *"
                    value={newAddress.state}
                    onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#174E37]"
                  />
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="Pincode *"
                    value={newAddress.pincode}
                    onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value.replace(/\D/g, '') })}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#174E37]"
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5">
                    {(['Home', 'Work', 'Other'] as const).map((tagOption) => (
                      <button
                        key={tagOption}
                        type="button"
                        onClick={() => setNewAddress({ ...newAddress, tag: tagOption })}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                          newAddress.tag === tagOption
                            ? 'bg-[#174E37] text-white border-[#174E37]'
                            : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {tagOption}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="px-4 py-1.5 bg-[#174E37] hover:bg-[#123E2C] disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    {savingAddress ? 'Saving...' : 'Save Address'}
                  </button>
                </div>
              </form>
            )}

            {loadingAddresses ? (
              <div className="space-y-2 pt-1">
                <div className="h-12 bg-gray-100 rounded-lg animate-pulse" />
              </div>
            ) : savedAddresses.length > 0 ? (
              <div className="space-y-2 pt-1">
                {savedAddresses.map((addr, idx) => (
                  <div key={addr.id || idx} className="p-3 rounded-lg bg-gray-50 border border-gray-100 text-xs flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">
                          {addr.fullName || addr.name || 'Customer'}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-[#174E37] text-[10px] font-semibold">
                          {addr.tag || 'Home'}
                        </span>
                      </div>
                      <div className="text-gray-600 mt-0.5 leading-relaxed">
                        {addr.addressLine || addr.addressLine1}
                      </div>
                      <div className="text-gray-500 mt-0.5">
                        {[addr.city, addr.state].filter(Boolean).join(', ')}
                        {addr.pincode ? ` - ${addr.pincode}` : ''}
                        {addr.phone ? ` · ${addr.phone}` : ''}
                      </div>
                    </div>
                    {addr.id && !String(addr.id).startsWith('order_addr_') && (
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="p-1 text-gray-400 hover:text-red-600 transition-colors shrink-0"
                        title="Remove address"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-gray-500 italic pt-1">
                No saved addresses yet. Add an address above or place an order to save it automatically.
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
                <span>Instant UPI refunds on prepaid cancellations</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
