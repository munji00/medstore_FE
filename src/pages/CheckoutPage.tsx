import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, ArrowLeft, Tag, Lock, CreditCard, Smartphone, Banknote, Building2, ChevronDown, ChevronUp } from 'lucide-react';
import { api, getCurrentUser, setCurrentUser, setAuthToken, savePlacedOrderNumber } from '../lib/api';

interface CheckoutPageProps {
  cart: any;
  onRefreshCart: () => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ cart, onRefreshCart }) => {
  const navigate = useNavigate();

  // Steps: 1 = Login, 2 = Delivery, 3 = Payment
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // User & Auth State
  const [user, setUser] = useState<any>(getCurrentUser());
  const [mobileInput, setMobileInput] = useState(user?.mobile?.replace(/\D/g, '').slice(-10) || '9876543210');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState(['1', '2', '3', '4', '5', '6']);
  const [authLoading, setAuthLoading] = useState(false);
  const [countdown, setCountdown] = useState(30);

  // Addresses State
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    fullName: 'Mohd Umair',
    tag: 'Home',
    phone: '+91 9876543210',
    addressLine: 'Flat 402, Green Valley Apartments, MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    isDefault: true
  });

  // Coupon in Checkout
  const [couponCode, setCouponCode] = useState('');
  const [couponMessage, setCouponMessage] = useState('');

  // Payment Selection
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'Netbanking' | 'Cash on delivery'>('UPI');
  const [selectedUpiApp, setSelectedUpiApp] = useState('Google Pay');
  const [upiIdInput, setUpiIdInput] = useState('');
  const [upiVerified, setUpiVerified] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  // Collapsible Order Summary for Mobile
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);

  useEffect(() => {
    const existing = getCurrentUser();
    if (existing) {
      setUser(existing);
      setCurrentStep(2);
      loadAddresses();
    }
  }, []);

  useEffect(() => {
    let timer: any;
    if (otpSent && countdown > 0) {
      timer = setInterval(() => setCountdown(c => c - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [otpSent, countdown]);

  const loadAddresses = async () => {
    try {
      const res = await api.getAddresses();
      if (res.success && res.data.length > 0) {
        setAddresses(res.data);
        const def = res.data.find((a: any) => a.isDefault) || res.data[0];
        setSelectedAddressId(def.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mobileInput.length !== 10) {
      alert('Please enter a valid 10-digit mobile number');
      return;
    }
    setAuthLoading(true);
    try {
      await api.requestOtp(mobileInput);
      setOtpSent(true);
      setCountdown(30);
    } catch (err: any) {
      alert(err.message || 'Error requesting OTP');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setAuthLoading(true);
    try {
      const res = await api.verifyOtp(mobileInput, otpCode.join(''));
      if (res.success) {
        setAuthToken(res.data.token);
        setCurrentUser(res.data.user);
        setUser(res.data.user);
        onRefreshCart();
        await loadAddresses();
        setCurrentStep(2);
      }
    } catch (err: any) {
      alert(err.message || 'Invalid OTP');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createAddress(newAddress);
      if (res.success) {
        await loadAddresses();
        setSelectedAddressId(res.data.id);
        setShowNewAddressForm(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    try {
      const res = await api.applyCoupon(couponCode.trim());
      if (res.success) {
        setCouponMessage(`Coupon applied: Rs. ${res.data.couponDiscount} saved`);
        onRefreshCart();
      }
    } catch (err: any) {
      setCouponMessage(err.message || 'Invalid coupon');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      alert('Please select or add a delivery address');
      return;
    }
    setIsPlacingOrder(true);
    try {
      const methodMapped = paymentMethod === 'Card' ? 'Cards' : paymentMethod === 'Netbanking' ? 'Net banking' : paymentMethod;
      const res = await api.createOrder({
        addressId: selectedAddressId,
        paymentMethod: methodMapped as any
      });
      if (res.success) {
        if (res.data?.orderNumber) {
          savePlacedOrderNumber(res.data.orderNumber);
        }
        onRefreshCart();
        navigate(`/orders/${res.data.orderNumber}`);
      }
    } catch (err: any) {
      alert(err.message || 'Error placing order');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const selectedAddress = addresses.find(a => a.id === selectedAddressId) || addresses[0];
  const itemsCount = cart?.items?.reduce((s: number, i: any) => s + i.quantity, 0) || 0;
  const isCod = paymentMethod === 'Cash on delivery';
  const codFee = isCod ? 49 : 0;
  const deliveryFee = cart?.deliveryFee || 0;
  const grandTotal = Math.max(0, (cart?.subtotal || 0) - (cart?.couponDiscount || 0) + deliveryFee + codFee);

  return (
    <div className="min-h-screen bg-[#F0F4EF] pb-24 md:pb-12">
      {/* Mobile-First Header matching M3a, m-checkout-delivery.png, m-checkout-payment.png */}
      <header className="bg-white text-gray-900 border-b border-gray-200/90 px-4 md:px-8 py-2.5 md:py-3 sticky top-0 z-40 shadow-2xs">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (currentStep > 1) setCurrentStep((currentStep - 1) as any);
              else navigate('/');
            }}
            className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 hover:text-[#174E37] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <Link to="/" className="flex items-center">
            <img
              src="/SidHerbs.png"
              alt="SidHerbs"
              className="h-7 sm:h-8 w-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>Secure</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-3xl mx-auto px-4 md:px-6 py-5">
        
        {/* 3-Segment Progress Bar matching M3a */}
        <div className="mb-4">
          <div className="grid grid-cols-3 gap-2 mb-2">
            <div className={`h-1.5 rounded-full ${currentStep >= 1 ? 'bg-[#174E37]' : 'bg-gray-300'}`} />
            <div className={`h-1.5 rounded-full ${currentStep >= 2 ? 'bg-[#174E37]' : 'bg-gray-300'}`} />
            <div className={`h-1.5 rounded-full ${currentStep >= 3 ? 'bg-[#174E37]' : 'bg-gray-300'}`} />
          </div>
          <div className="text-xs font-semibold text-gray-600">
            {currentStep === 1 && 'Step 1 of 3 · Login'}
            {currentStep === 2 && 'Step 2 of 3 · Delivery'}
            {currentStep === 3 && 'Step 3 of 3 · Payment'}
          </div>
        </div>

        {/* STEP 1: LOGIN (MOBILE + OTP) matching M3a. Login (mobile OTP).png */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-7 shadow-xs">
              <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
                Login to continue
              </h1>
              <p className="text-sm text-gray-600 mt-1 mb-6">
                We send a 6-digit OTP to verify your mobile number. No password needed.
              </p>

              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider mb-2">
                      Mobile number
                    </label>
                    <div className="flex rounded-lg border border-gray-300 overflow-hidden focus-within:ring-2 focus-within:ring-[#174E37] focus-within:border-transparent">
                      <span className="bg-[#E6ECE4] px-4 py-3 text-sm font-bold text-gray-800 border-r border-gray-300 flex items-center justify-center">
                        +91
                      </span>
                      <input
                        type="tel"
                        maxLength={10}
                        value={mobileInput}
                        onChange={(e) => setMobileInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="10-digit mobile number"
                        className="w-full px-4 py-3 text-sm font-medium text-gray-900 outline-none"
                        required
                        autoFocus
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading || mobileInput.length !== 10}
                    className="w-full py-3.5 bg-[#174E37] hover:bg-[#123E2C] text-white font-bold text-sm rounded-lg transition-colors shadow-sm disabled:opacity-50"
                  >
                    {authLoading ? 'Sending OTP...' : 'Send OTP'}
                  </button>
                </form>
              ) : (
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                        Enter 6-digit OTP
                      </label>
                      <span className="text-xs text-gray-500">Sent to +91 {mobileInput}</span>
                    </div>

                    {/* 6 Individual Square OTP Boxes matching Wireframe M3a */}
                    <div className="grid grid-cols-6 gap-2 sm:gap-3">
                      {otpCode.map((digit, idx) => (
                        <input
                          key={idx}
                          id={`otp-box-${idx}`}
                          type="text"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '');
                            const next = [...otpCode];
                            next[idx] = val;
                            setOtpCode(next);
                            if (val && idx < 5) {
                              const nextInput = document.getElementById(`otp-box-${idx + 1}`);
                              nextInput?.focus();
                            }
                          }}
                          className="w-full aspect-square text-center font-extrabold text-lg text-gray-900 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#174E37] focus:border-transparent outline-none"
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-600 mt-3">
                      <span>
                        {countdown > 0 ? `Resend OTP in 00:${countdown < 10 ? '0' : ''}${countdown}` : (
                          <button
                            type="button"
                            onClick={() => {
                              setCountdown(30);
                              api.requestOtp(mobileInput);
                            }}
                            className="font-semibold text-[#174E37] hover:underline"
                          >
                            Resend OTP
                          </button>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOtpSent(false)}
                        className="text-[#174E37] font-semibold hover:underline"
                      >
                        Change number
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={authLoading || otpCode.some(d => !d)}
                    className="w-full py-3.5 bg-[#174E37] hover:bg-[#123E2C] text-white font-bold text-sm rounded-lg transition-colors shadow-sm disabled:opacity-50"
                  >
                    {authLoading ? 'Verifying...' : 'Verify and continue'}
                  </button>

                  <p className="text-[11px] text-gray-500 text-center">
                    By continuing you agree to our <span className="underline">Terms</span> and <span className="underline">Privacy Policy</span>.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: DELIVERY DETAILS matching m-checkout-delivery.png */}
        {currentStep === 2 && (
          <div className="space-y-4">
            {/* Delivery address Card */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs">
              <h2 className="text-lg font-bold text-gray-900 mb-3.5">
                Delivery address
              </h2>

              <div className="space-y-3">
                {addresses.map((addr) => {
                  const isSelected = selectedAddressId === addr.id;
                  return (
                    <label
                      key={addr.id}
                      className={`block p-4 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'border-2 border-[#174E37] bg-emerald-50/20'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="address"
                          checked={isSelected}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-1 w-4 h-4 text-[#174E37] focus:ring-[#174E37]"
                        />
                        <div className="flex-1 text-sm">
                          <div className="flex items-center gap-2 font-bold text-gray-900">
                            <span>{addr.fullName}</span>
                            <span className="text-[11px] bg-[#E6ECE4] text-emerald-900 px-2 py-0.5 rounded-full font-semibold">
                              {addr.tag || 'Home'}
                            </span>
                          </div>
                          <div className="text-gray-600 mt-1">
                            {addr.addressLine}, {addr.city}, {addr.state}, {addr.pincode}
                          </div>
                          <div className="text-gray-600 font-medium mt-0.5">
                            {addr.phone}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}

                {/* + Add a new address button */}
                {!showNewAddressForm ? (
                  <button
                    type="button"
                    onClick={() => setShowNewAddressForm(true)}
                    className="w-full py-3 rounded-xl border border-dashed border-gray-400 text-gray-800 font-bold text-sm hover:bg-gray-50 transition-colors flex items-center justify-center gap-1.5"
                  >
                    + Add a new address
                  </button>
                ) : (
                  <form onSubmit={handleCreateAddress} className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3 text-sm">
                    <h3 className="font-bold text-gray-900">New Address</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Full Name"
                        value={newAddress.fullName}
                        onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                        className="p-2 border rounded bg-white"
                        required
                      />
                      <input
                        type="tel"
                        placeholder="Phone"
                        value={newAddress.phone}
                        onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                        className="p-2 border rounded bg-white"
                        required
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Address line (House, Street, Area)"
                      value={newAddress.addressLine}
                      onChange={(e) => setNewAddress({ ...newAddress, addressLine: e.target.value })}
                      className="w-full p-2 border rounded bg-white"
                      required
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="City"
                        value={newAddress.city}
                        onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                        className="p-2 border rounded bg-white"
                        required
                      />
                      <input
                        type="text"
                        placeholder="State"
                        value={newAddress.state}
                        onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                        className="p-2 border rounded bg-white"
                        required
                      />
                      <input
                        type="text"
                        placeholder="Pincode"
                        maxLength={6}
                        value={newAddress.pincode}
                        onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                        className="p-2 border rounded bg-white"
                        required
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowNewAddressForm(false)}
                        className="px-3 py-1.5 text-xs text-gray-600 font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 bg-[#174E37] text-white text-xs font-bold rounded"
                      >
                        Save Address
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Expected Delivery & COD note matching m-checkout-delivery.png */}
              <div className="mt-4 pt-3 border-t border-gray-100 text-xs text-gray-700 flex items-center justify-between">
                <span>Expected delivery by <strong className="text-gray-900">25 Nov 2026</strong></span>
                <span className="text-emerald-800 font-semibold">COD available</span>
              </div>
            </div>

            {/* Coupon Code Card matching m-checkout-delivery.png */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-gray-900 mb-2.5">Coupon code</h3>
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter code (e.g. AYURVEDA10)"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm uppercase focus:ring-1 focus:ring-[#174E37] outline-none"
                />
                <button
                  type="submit"
                  className="px-5 py-2 border border-[#174E37] text-[#174E37] hover:bg-emerald-50 rounded-lg text-sm font-bold transition-colors"
                >
                  Apply
                </button>
              </form>
              {couponMessage && (
                <div className="text-xs text-emerald-800 font-semibold mt-2">
                  {couponMessage}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: PAYMENT matching m-checkout-payment.png */}
        {currentStep === 3 && (
          <div className="space-y-4">
            {/* Deliver to card */}
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs flex items-center justify-between">
              <div className="text-xs md:text-sm">
                <div className="font-bold text-gray-900 mb-0.5">Deliver to</div>
                <div className="text-gray-700">
                  {selectedAddress?.fullName}, {selectedAddress?.addressLine}, {selectedAddress?.city} {selectedAddress?.pincode}
                </div>
                <div className="text-gray-500 text-xs mt-0.5">
                  Mobile: {selectedAddress?.phone} (verified)
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="text-xs font-bold text-[#174E37] hover:underline"
              >
                Change
              </button>
            </div>

            {/* Payment Method Selector matching m-checkout-payment.png */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs space-y-3.5">
              <h2 className="text-lg font-bold text-gray-900 mb-3">
                Payment method
              </h2>

              {/* UPI Option */}
              <div className={`p-4 rounded-xl border transition-all ${
                paymentMethod === 'UPI' ? 'border-2 border-[#174E37] bg-emerald-50/20' : 'border-gray-200'
              }`}>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'UPI'}
                    onChange={() => setPaymentMethod('UPI')}
                    className="w-4 h-4 text-[#174E37] focus:ring-[#174E37]"
                  />
                  <div>
                    <div className="font-bold text-gray-900 text-sm">UPI</div>
                    <div className="text-xs text-gray-500">Pay with any UPI app</div>
                  </div>
                </label>

                {paymentMethod === 'UPI' && (
                  <div className="mt-4 pl-7 space-y-3">
                    {/* App Chips matching m-checkout-payment.png */}
                    <div className="flex gap-2">
                      {['Google Pay', 'PhonePe', 'Paytm'].map(app => (
                        <button
                          key={app}
                          type="button"
                          onClick={() => setSelectedUpiApp(app)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                            selectedUpiApp === app
                              ? 'bg-[#174E37] text-white border-[#174E37]'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                          }`}
                        >
                          {app}
                        </button>
                      ))}
                    </div>

                    {/* Or enter UPI ID */}
                    <div className="pt-2">
                      <div className="text-xs text-gray-600 mb-1 font-medium">Or enter UPI ID</div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="name@bank"
                          value={upiIdInput}
                          onChange={(e) => {
                            setUpiIdInput(e.target.value);
                            setUpiVerified(false);
                          }}
                          className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs md:text-sm outline-none focus:ring-1 focus:ring-[#174E37]"
                        />
                        <button
                          type="button"
                          onClick={() => setUpiVerified(true)}
                          className="px-4 py-1.5 border border-[#174E37] text-[#174E37] rounded-lg text-xs font-bold hover:bg-emerald-50"
                        >
                          {upiVerified ? 'Verified ✓' : 'Verify'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Card Option */}
              <div className={`p-4 rounded-xl border transition-all ${
                paymentMethod === 'Card' ? 'border-2 border-[#174E37] bg-emerald-50/20' : 'border-gray-200'
              }`}>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Card'}
                    onChange={() => setPaymentMethod('Card')}
                    className="w-4 h-4 text-[#174E37] focus:ring-[#174E37]"
                  />
                  <div>
                    <div className="font-bold text-gray-900 text-sm">Debit or credit card</div>
                    <div className="text-xs text-gray-500">Visa, Mastercard, RuPay</div>
                  </div>
                </label>
              </div>

              {/* Netbanking Option */}
              <div className={`p-4 rounded-xl border transition-all ${
                paymentMethod === 'Netbanking' ? 'border-2 border-[#174E37] bg-emerald-50/20' : 'border-gray-200'
              }`}>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Netbanking'}
                    onChange={() => setPaymentMethod('Netbanking')}
                    className="w-4 h-4 text-[#174E37] focus:ring-[#174E37]"
                  />
                  <div>
                    <div className="font-bold text-gray-900 text-sm">Netbanking</div>
                    <div className="text-xs text-gray-500">All major banks</div>
                  </div>
                </label>
              </div>

              {/* Cash on Delivery Option */}
              <div className={`p-4 rounded-xl border transition-all ${
                paymentMethod === 'Cash on delivery' ? 'border-2 border-[#174E37] bg-emerald-50/20' : 'border-gray-200'
              }`}>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'Cash on delivery'}
                    onChange={() => setPaymentMethod('Cash on delivery')}
                    className="w-4 h-4 text-[#174E37] focus:ring-[#174E37]"
                  />
                  <div>
                    <div className="font-bold text-gray-900 text-sm">Cash on delivery</div>
                    <div className="text-xs text-gray-500">Extra charge of Rs. 49 applies</div>
                  </div>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Collapsible Order Summary matching Wireframes M3a, m-checkout-delivery, m-checkout-payment */}
        <div className="mt-4 bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => setIsSummaryOpen(!isSummaryOpen)}
            className="w-full p-4 flex items-center justify-between font-bold text-sm text-gray-900 hover:bg-gray-50"
          >
            <span>Order summary ({itemsCount} items) · Rs. {grandTotal}</span>
            {isSummaryOpen ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
          </button>

          {isSummaryOpen && (
            <div className="p-4 pt-0 border-t border-gray-100 text-xs md:text-sm space-y-2.5">
              <div className="space-y-2 py-2 border-b border-gray-100">
                {cart?.items?.map((item: any) => {
                  const itemKey = item.comboId ? `${item.productId}_${item.comboId}` : item.productId;
                  const displayName = item.comboName
                    ? `${item.product?.name || item.name} (${item.comboName})`
                    : (item.product?.name || item.name);

                  return (
                    <div key={itemKey} className="flex justify-between items-center text-gray-700">
                      <span className="truncate pr-2">{displayName} × {item.quantity}</span>
                      <span className="font-semibold">Rs. {item.itemTotal}</span>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>Rs. {cart?.subtotal || 0}</span>
              </div>
              {cart?.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>Coupon discount</span>
                  <span>- Rs. {cart.couponDiscount}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>Delivery fee</span>
                <span>{deliveryFee === 0 ? 'FREE' : `Rs. ${deliveryFee}`}</span>
              </div>
              {isCod && (
                <div className="flex justify-between text-gray-600">
                  <span>COD convenience fee</span>
                  <span>Rs. {codFee}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-900 font-bold text-sm pt-2 border-t border-gray-100">
                <span>Total Amount</span>
                <span>Rs. {grandTotal}</span>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Sticky Bottom Action Bar for Steps 2 & 3 matching m-checkout-delivery.png & m-checkout-payment.png */}
      {currentStep > 1 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 px-4 md:px-8 py-3 shadow-lg">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] text-gray-500">Total</div>
              <div className="text-xl font-extrabold text-gray-900">Rs. {grandTotal}</div>
            </div>

            {currentStep === 2 && (
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="py-3 px-8 bg-[#174E37] hover:bg-[#123E2C] text-white font-bold text-sm rounded-lg shadow-sm transition-colors"
              >
                Continue to payment
              </button>
            )}

            {currentStep === 3 && (
              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={isPlacingOrder}
                className="py-3 px-8 bg-[#174E37] hover:bg-[#123E2C] text-white font-bold text-sm rounded-lg shadow-sm transition-colors disabled:opacity-50"
              >
                {isPlacingOrder ? 'Processing...' : 'Pay now'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
