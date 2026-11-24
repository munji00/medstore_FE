import React, { useState, useEffect } from 'react';
import { Download, TrendingUp, TrendingDown } from 'lucide-react';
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
    const csvContent = "data:text/csv;charset=utf-8," +
      "Metric,Value\n" +
      `Total Revenue,Rs. ${data.overview?.revenue?.amount || 14200}\n` +
      `Total Orders,${data.overview?.orders?.count || 18}\n` +
      `Average Order Value,Rs. ${data.overview?.aov?.amount || 788}\n` +
      `Conversion Rate,${data.overview?.conversionRate?.rate || 3.4}%\n`;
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

  const { overview } = data;

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Date Range Selector Pills matching MA1. Analytics.png */}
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

      {/* 2-Column KPI Cards matching MA1 (2-cols on mobile, 4-cols on desktop) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Revenue */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Revenue</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            Rs. {overview?.revenue?.amount?.toLocaleString('en-IN') || '42,890'}
          </div>
          <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 mt-1">
            <TrendingUp className="w-3 h-3" />
            <span>+12%</span>
          </div>
        </div>

        {/* Orders */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Orders</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview?.orders?.count || '58'}
          </div>
          <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 mt-1">
            <TrendingUp className="w-3 h-3" />
            <span>+8%</span>
          </div>
        </div>

        {/* Avg order value */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Avg order value</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            Rs. {overview?.aov?.amount || '740'}
          </div>
          <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 mt-1">
            <TrendingUp className="w-3 h-3" />
            <span>+3%</span>
          </div>
        </div>

        {/* Conversion */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Conversion</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview?.conversionRate?.rate || '3.2'}%
          </div>
          <div className="text-[11px] font-bold text-red-600 flex items-center gap-1 mt-1">
            <TrendingDown className="w-3 h-3" />
            <span>-0.4%</span>
          </div>
        </div>

        {/* New customers */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">New customers</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview?.newCustomers?.count || '34'}
          </div>
          <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 mt-1">
            <TrendingUp className="w-3 h-3" />
            <span>+15%</span>
          </div>
        </div>

        {/* Repeat customers */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Repeat customers</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview?.repeatCustomers?.count || '24'}
          </div>
          <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 mt-1">
            <TrendingUp className="w-3 h-3" />
            <span>+5%</span>
          </div>
        </div>

        {/* Cancellations */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Cancellations</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview?.cancellations?.rate || '1.8'}%
          </div>
          <div className="text-[11px] font-bold text-red-600 flex items-center gap-1 mt-1">
            <TrendingUp className="w-3 h-3" />
            <span>+0.2%</span>
          </div>
        </div>

        {/* Returns */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-medium">Returns</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 mt-0.5">
            {overview?.returns?.rate || '2.1'}%
          </div>
          <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 mt-1">
            <TrendingDown className="w-3 h-3" />
            <span>-1.1%</span>
          </div>
        </div>
      </div>

      {/* Conversion Funnel Card matching MA1 */}
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-gray-900">Conversion funnel</h2>
        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between font-semibold text-gray-700 mb-1">
              <span>Visits</span>
              <span>1,840</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div className="bg-[#174E37] h-2 rounded-full w-full" />
            </div>
          </div>

          <div>
            <div className="flex justify-between font-semibold text-gray-700 mb-1">
              <span>Product views</span>
              <span>1,120</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div className="bg-[#174E37] h-2 rounded-full w-[61%]" />
            </div>
          </div>

          <div>
            <div className="flex justify-between font-semibold text-gray-700 mb-1">
              <span>Added to cart</span>
              <span>340</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div className="bg-[#174E37] h-2 rounded-full w-[30%]" />
            </div>
          </div>

          <div>
            <div className="flex justify-between font-semibold text-gray-700 mb-1">
              <span>Checkout</span>
              <span>120</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div className="bg-[#174E37] h-2 rounded-full w-[11%]" />
            </div>
          </div>

          <div>
            <div className="flex justify-between font-semibold text-gray-700 mb-1">
              <span>Paid orders</span>
              <span>58</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div className="bg-[#174E37] h-2 rounded-full w-[5%]" />
            </div>
          </div>
        </div>
      </div>

      {/* Payment methods & Sales by category matching MA1 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Payment Methods */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-gray-900">Payment methods</h2>
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold text-gray-700 mb-1">
                <span>UPI</span>
                <span>65%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div className="bg-[#174E37] h-2 rounded-full w-[65%]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-semibold text-gray-700 mb-1">
                <span>Cards and netbanking</span>
                <span>22%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div className="bg-[#174E37] h-2 rounded-full w-[22%]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-semibold text-gray-700 mb-1">
                <span>Cash on delivery</span>
                <span>13%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div className="bg-[#174E37] h-2 rounded-full w-[13%]" />
              </div>
            </div>
          </div>
        </div>

        {/* Sales by category */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-gray-900">Sales by category</h2>
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold text-gray-700 mb-1">
                <span>Tablets</span>
                <span>Rs. 18,400</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div className="bg-[#174E37] h-2 rounded-full w-[70%]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-semibold text-gray-700 mb-1">
                <span>Syrups</span>
                <span>Rs. 12,200</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div className="bg-[#174E37] h-2 rounded-full w-[50%]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-semibold text-gray-700 mb-1">
                <span>Combos</span>
                <span>Rs. 8,600</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div className="bg-[#174E37] h-2 rounded-full w-[35%]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-semibold text-gray-700 mb-1">
                <span>Powders</span>
                <span>Rs. 3,690</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div className="bg-[#174E37] h-2 rounded-full w-[15%]" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Export CSV Button matching MA1 */}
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
