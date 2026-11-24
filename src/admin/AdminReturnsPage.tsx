import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';

export const AdminReturnsPage: React.FC = () => {
  const [returns, setReturns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReturns();
  }, []);

  const fetchReturns = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminReturns();
      if (res.success) {
        setReturns(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await api.approveReturn(id);
      fetchReturns();
    } catch (e) {
      alert('Failed to approve return');
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Please enter rejection reason:');
    if (!reason) return;
    try {
      await api.rejectReturn(id, reason);
      fetchReturns();
    } catch (e) {
      alert('Failed to reject return');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Returns Queue</h1>
        <p className="text-xs text-gray-500 mt-1">Approve or reject customer medicine return requests</p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b bg-[#F4F7F4] text-gray-700 font-bold">
                <th className="py-3 px-4">Return ID</th>
                <th className="py-3 px-3">Order #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-3">Reason</th>
                <th className="py-3 px-3">Refund Amount</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400">Loading returns...</td>
                </tr>
              ) : returns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-500">No return requests in queue.</td>
                </tr>
              ) : (
                returns.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-bold text-gray-900">{r.id}</td>
                    <td className="py-3 px-3 font-semibold text-[#174E37]">{r.orderNumber}</td>
                    <td className="py-3 px-4 text-gray-800">{r.customerName}</td>
                    <td className="py-3 px-3 text-gray-600 max-w-xs truncate">{r.reason}</td>
                    <td className="py-3 px-3 font-bold text-gray-900">Rs. {r.refundAmount}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          r.status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : r.status === 'Rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {r.status === 'Requested' ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleApprove(r.id)}
                            className="bg-[#174E37] hover:bg-[#123E2C] text-white px-2.5 py-1 rounded text-xs font-semibold"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReject(r.id)}
                            className="border border-red-500 text-red-600 hover:bg-red-50 px-2.5 py-1 rounded text-xs font-semibold"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
