import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { api } from '../lib/api';

export const AdminAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [range, setRange] = useState('30 days');
  const [loading, setLoading] = useState(true);

  const ranges = ['Today', '7 days', '30 days', 'Custom'];

  useEffect(() => {
    fetchAnalytics();
  }, [range]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminAnalytics(range);
      if (res.success) {
        setData(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (!data) return;
    const overview = data.overview || data.kpiCards || {};
    const csvContent = "data:text/csv;charset=utf-8," +
      "Metric,Value\n" +
      `Total Revenue,Rs. ${overview.revenue?.amount ?? 0}\n` +
      `Total Orders,${overview.orders?.count ?? 0}\n` +
      `Average Order Value,Rs. ${overview.aov?.amount ?? 0}\n` +
      `Conversion Rate,${overview.conversionRate?.rate ?? 0}%\n`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `medstore_analytics_${range}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-20 bg-white rounded-xl border border-gray-200" />
          ))}
        </div>
      </div>
    );
  }

  const overview = data.overview || data.kpiCards || {};
  const funnel: Array<{ label: string; count: number; percent: number }> = Array.isArray(data.funnel) ? data.funnel : [];
  const paymentMethods: Array<{ method: string; count?: number; percentage: number }> = Array.isArray(data.paymentMethods) ? data.paymentMethods : [];
  const salesByCategory: Array<{ category: string; amount: number; percentage: number }> = Array.isArray(data.salesByCategory) ? data.salesByCategory : [];

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Date Range Selector Pills */}
      <div className="flex bg-white rounded-xl p-1.5 border border-gray-200 text-xs font-bold gap-1 justify-between sm:justify-start">
        {ranges.map((r) => {
          const active = range === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg transition-colors text-center ${
                active
                  ? 'bg-[#174E37] text-white shadow-xs'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              {r}
            </button>
          );
        })}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Revenue</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            Rs. {Number(overview.revenue?.amount ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] font-semibold text-gray-500 mt-1">
            Paid orders total
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Orders</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview.orders?.count ?? 0}
          </div>
          <div className="text-[11px] font-semibold text-gray-500 mt-1">
            In selected period
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Avg order value</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            Rs. {Number(overview.aov?.amount ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] font-semibold text-gray-500 mt-1">
            Per order
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Conversion</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview.conversionRate?.rate ?? 0}%
          </div>
          <div className="text-[11px] font-semibold text-gray-500 mt-1">
            Paid / initiated
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">New customers</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview.newCustomers?.count ?? 0}
          </div>
          <div className="text-[11px] font-semibold text-gray-500 mt-1">
            Registered / first-time
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Repeat customers</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview.repeatCustomers?.count ?? 0}
          </div>
          <div className="text-[11px] font-semibold text-gray-500 mt-1">
            2+ orders
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Cancellations</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview.cancellations?.rate ?? overview.cancellationRate?.rate ?? 0}%
          </div>
          <div className="text-[11px] font-semibold text-gray-500 mt-1">
            Of placed orders
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Returns</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview.returns?.rate ?? overview.returnRate?.rate ?? 0}%
          </div>
          <div className="text-[11px] font-semibold text-gray-500 mt-1">
            Of placed orders
          </div>
        </div>
      </div>

      {/* Conversion Funnel */}
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-gray-900">Conversion funnel</h2>
        {funnel.length === 0 ? (
          <p className="text-xs text-gray-500">No funnel activity recorded yet.</p>
        ) : (
          <div className="space-y-3 text-xs">
            {funnel.map((step) => (
              <div key={step.label}>
                <div className="flex justify-between font-semibold text-gray-700 mb-1">
                  <span>{step.label}</span>
                  <span>{Number(step.count ?? 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-[#174E37] h-2 rounded-full transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, Number(step.percent ?? 0)))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment methods & Sales by category */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-gray-900">Payment methods</h2>
          {paymentMethods.length === 0 ? (
            <p className="text-xs text-gray-500">No order payment data yet.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {paymentMethods.map((pm) => (
                <div key={pm.method}>
                  <div className="flex justify-between font-semibold text-gray-700 mb-1">
                    <span>{pm.method}</span>
                    <span>{pm.percentage ?? 0}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className="bg-[#174E37] h-2 rounded-full transition-all"
                      style={{ width: `${Math.min(100, Math.max(0, Number(pm.percentage ?? 0)))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-gray-900">Sales by category</h2>
          {salesByCategory.length === 0 ? (
            <p className="text-xs text-gray-500">No categories or category sales yet.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {salesByCategory.map((cat) => (
                <div key={cat.category}>
                  <div className="flex justify-between font-semibold text-gray-700 mb-1">
                    <span>{cat.category}</span>
                    <span>Rs. {Number(cat.amount ?? 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className="bg-[#174E37] h-2 rounded-full transition-all"
                      style={{ width: `${Math.min(100, Math.max(0, Number(cat.percentage ?? 0)))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Export CSV Button */}
      <button
        type="button"
        onClick={handleExportCSV}
        className="w-full py-3.5 bg-white border border-[#174E37] text-[#174E37] hover:bg-emerald-50 rounded-xl font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-2"
      >
        <Download className="w-4 h-4" />
        <span>Export CSV</span>
      </button>
    </div>
  );
};
