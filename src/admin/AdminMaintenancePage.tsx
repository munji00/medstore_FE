import React, { useState } from 'react';
import { Wrench, Clock, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';

export const AdminMaintenancePage: React.FC = () => {
  const [isLive, setIsLive] = useState(true);
  const [quickDuration, setQuickDuration] = useState('1 hour');
  const [startDate, setStartDate] = useState('24/11/2026, 02:00');
  const [endDate, setEndDate] = useState('24/11/2026, 03:00');
  const [customerMessage, setCustomerMessage] = useState(
    'We are improving MedStore. We will be back at 03:00 AM.'
  );

  // Checkboxes matching Wireframe A6 & MA6
  const [showCountdown, setShowCountdown] = useState(true);
  const [allowAdminAccess, setAllowAdminAccess] = useState(true);
  const [keepOrderTracking, setKeepOrderTracking] = useState(false);
  const [pausePaymentWebhooks, setPausePaymentWebhooks] = useState(false);

  // Scheduled history
  const [scheduledList, setScheduledList] = useState([
    {
      id: 1,
      start: '24 Nov 2026, 02:00',
      end: '24 Nov 2026, 03:00',
      status: 'Scheduled'
    },
    {
      id: 2,
      start: '15 Nov 2026, 01:00',
      end: '15 Nov 2026, 02:00',
      status: 'Completed'
    },
    {
      id: 3,
      start: '08 Nov 2026, 02:30',
      end: '08 Nov 2026, 03:30',
      status: 'Completed'
    }
  ]);

  const [notification, setNotification] = useState<string | null>(null);

  const handleQuickDuration = (duration: string) => {
    setQuickDuration(duration);
    if (duration === '30 min') {
      setEndDate('24/11/2026, 02:30');
    } else if (duration === '1 hour') {
      setEndDate('24/11/2026, 03:00');
    } else if (duration === '2 hours') {
      setEndDate('24/11/2026, 04:00');
    }
  };

  const handleToggleLive = () => {
    if (isLive) {
      if (confirm('Start emergency maintenance now? Storefront visitors will see the maintenance page.')) {
        setIsLive(false);
        showNotify('Maintenance mode is now ACTIVE.');
      }
    } else {
      setIsLive(true);
      showNotify('Storefront is now LIVE.');
    }
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newEntry = {
      id: Date.now(),
      start: startDate,
      end: endDate,
      status: 'Scheduled'
    };
    setScheduledList([newEntry, ...scheduledList]);
    showNotify('Maintenance window scheduled successfully.');
  };

  const handleCancelSchedule = (id: number) => {
    setScheduledList(scheduledList.filter((item) => item.id !== id));
    showNotify('Scheduled maintenance cancelled.');
  };

  const showNotify = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  return (
    <div className="space-y-5 pb-16 md:pb-6">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Maintenance mode</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Schedule store maintenance or activate emergency downtime
          </p>
        </div>
      </div>

      {notification && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* Top Website Status Card matching Wireframe A6 & MA6 */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-gray-900 mb-1.5">Website status</h2>
          <div className="flex items-center gap-2.5">
            {isLive ? (
              <span className="bg-[#E2F1E8] text-[#174E37] text-xs font-extrabold px-3 py-1 rounded-full">
                Live
              </span>
            ) : (
              <span className="bg-red-100 text-red-800 text-xs font-extrabold px-3 py-1 rounded-full animate-pulse">
                Maintenance active
              </span>
            )}
            <span className="text-xs text-gray-600">
              {isLive ? 'Customers can browse and order' : 'Maintenance banner is active'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleLive}
          className={`px-5 py-2.5 rounded-lg text-xs font-bold text-white transition-colors shadow-2xs ${
            isLive ? 'bg-[#A83B3B] hover:bg-[#8F2F2F]' : 'bg-[#174E37] hover:bg-[#123E2C]'
          }`}
        >
          {isLive ? 'Start maintenance now' : 'End maintenance now'}
        </button>
      </div>

      {/* Two Column Grid for Desktop (Left: Schedule Form, Right: Customer View Preview & Info) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left Column: Schedule Maintenance Form (Matching A6 & MA6) */}
        <div className="lg:col-span-7 bg-white rounded-xl p-5 md:p-6 border border-gray-200/90 shadow-2xs space-y-5">
          <h2 className="text-sm md:text-base font-bold text-gray-900">
            Schedule maintenance
          </h2>

          <form onSubmit={handleScheduleSubmit} className="space-y-4 text-xs">
            {/* Quick duration pills matching Wireframe A6 & MA6 */}
            <div>
              <label className="block font-bold text-gray-800 mb-2">Quick duration</label>
              <div className="flex flex-wrap gap-2">
                {['30 min', '1 hour', '2 hours', 'Custom'].map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => handleQuickDuration(dur)}
                    className={`px-4 py-1.5 rounded-full font-bold text-xs transition-colors ${
                      quickDuration === dur
                        ? 'bg-[#174E37] text-white shadow-2xs'
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {dur}
                  </button>
                ))}
              </div>
            </div>

            {/* Date time inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-bold text-gray-800 mb-1">Start date and time</label>
                <input
                  type="text"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#174E37]"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-800 mb-1">End date and time</label>
                <input
                  type="text"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#174E37]"
                />
              </div>
            </div>

            <div className="text-[11px] text-gray-500 font-medium">
              Time zone: India Standard Time (IST) · Duration: {quickDuration}
            </div>

            {/* Message shown to customers */}
            <div>
              <label className="block font-bold text-gray-800 mb-1">
                Message shown to customers
              </label>
              <textarea
                rows={3}
                value={customerMessage}
                onChange={(e) => setCustomerMessage(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#174E37]"
              />
            </div>

            {/* 4 Checkboxes matching Wireframe A6 & MA6 */}
            <div className="space-y-2.5 pt-1">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-800">
                <input
                  type="checkbox"
                  checked={showCountdown}
                  onChange={(e) => setShowCountdown(e.target.checked)}
                  className="rounded text-[#174E37] focus:ring-[#174E37]"
                />
                <span>Show countdown timer to customers</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-800">
                <input
                  type="checkbox"
                  checked={allowAdminAccess}
                  onChange={(e) => setAllowAdminAccess(e.target.checked)}
                  className="rounded text-[#174E37] focus:ring-[#174E37]"
                />
                <span>Allow admin panel access during maintenance</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-800">
                <input
                  type="checkbox"
                  checked={keepOrderTracking}
                  onChange={(e) => setKeepOrderTracking(e.target.checked)}
                  className="rounded text-[#174E37] focus:ring-[#174E37]"
                />
                <span>Keep order tracking page available</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-800">
                <input
                  type="checkbox"
                  checked={pausePaymentWebhooks}
                  onChange={(e) => setPausePaymentWebhooks(e.target.checked)}
                  className="rounded text-[#174E37] focus:ring-[#174E37]"
                />
                <span>Pause payment webhooks processing alerts</span>
              </label>
            </div>

            {/* Form Actions matching Wireframe A6 & MA6 */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => handleQuickDuration('1 hour')}
                className="border border-gray-300 px-4 py-2 rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#174E37] hover:bg-[#123E2C] text-white px-5 py-2 rounded-lg font-bold shadow-2xs transition-colors"
              >
                Schedule maintenance
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Customer View Preview & What Happens Card */}
        <div className="lg:col-span-5 space-y-5">
          {/* Customer View Preview Card matching Wireframe A6 & MA6 */}
          <div className="bg-white rounded-xl p-5 border border-gray-200/90 shadow-2xs space-y-3">
            <h2 className="text-sm font-bold text-gray-900">
              Customer view preview
            </h2>

            <div className="bg-[#F4F7F3] border border-gray-200 rounded-xl p-6 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#E2ECE0] flex items-center justify-center text-gray-600">
                <Wrench className="w-6 h-6 text-[#174E37]" />
              </div>
              <h3 className="font-extrabold text-base text-gray-900">
                We will be back soon
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed max-w-xs mx-auto">
                {customerMessage}
              </p>
              {showCountdown && (
                <div className="inline-block bg-[#E2F1E8] text-[#174E37] text-xs font-extrabold px-3.5 py-1 rounded-full shadow-2xs">
                  Back in 01:59:42
                </div>
              )}
            </div>
          </div>

          {/* What happens informational card matching Wireframe A6 */}
          <div className="bg-white rounded-xl p-5 border border-gray-200/90 shadow-2xs space-y-2">
            <h2 className="text-xs font-bold text-gray-900">What happens</h2>
            <p className="text-xs text-gray-600 leading-relaxed">
              Store pages show the maintenance page. Orders already placed are not affected. Courier and payment webhooks keep working in the background. The site returns to normal automatically at the end time.
            </p>
          </div>
        </div>
      </div>

      {/* Scheduled and Past Maintenance Table (Desktop) / Cards (Mobile) matching Wireframe A6 & MA6 */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/90 shadow-2xs space-y-4">
        <h2 className="text-sm font-bold text-gray-900">
          Scheduled and past maintenance
        </h2>

        {/* Desktop Table matching Wireframe A6 */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-[#E6ECE4] text-gray-800 font-bold border-b border-gray-200">
                <th className="py-2.5 px-4 rounded-l-md">Start</th>
                <th className="py-2.5 px-4">End</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 rounded-r-md">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {scheduledList.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50/60">
                  <td className="py-3 px-4 font-medium text-gray-900">{row.start}</td>
                  <td className="py-3 px-4 text-gray-600">{row.end}</td>
                  <td className="py-3 px-4">
                    {row.status === 'Scheduled' ? (
                      <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                        Scheduled
                      </span>
                    ) : (
                      <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                        Completed
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {row.status === 'Scheduled' ? (
                      <button
                        onClick={() => handleCancelSchedule(row.id)}
                        className="text-[#174E37] hover:underline font-bold"
                      >
                        Cancel schedule
                      </button>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards matching Wireframe MA6 */}
        <div className="md:hidden space-y-3">
          {scheduledList.map((row) => (
            <div
              key={row.id}
              className="p-3.5 rounded-lg border border-gray-200 flex items-center justify-between text-xs"
            >
              <div>
                <div className="font-bold text-gray-900">
                  {row.start} to {row.end.split(',')[1] || row.end}
                </div>
                <div className="text-[11px] text-gray-500 mt-0.5">{row.status}</div>
              </div>

              <div>
                {row.status === 'Scheduled' ? (
                  <button
                    onClick={() => handleCancelSchedule(row.id)}
                    className="border border-[#174E37] text-[#174E37] hover:bg-emerald-50 px-3 py-1 rounded text-xs font-bold"
                  >
                    Cancel
                  </button>
                ) : (
                  <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-1 rounded-full">
                    Done
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
