import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api';

export const AdminSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<any>({
    codFee: 49,
    freeDeliveryThreshold: 500,
    defaultDeliveryFee: 40,
    maxCodOrderValue: 5000,
    defaultReturnWindowDays: 7,
    defaultCourier: 'Delhivery'
  });
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.getSettings();
      if (res.success) {
        setSettings(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      alert('Failed to update settings');
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading settings...</div>;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Platform Settings</h1>
        <p className="text-xs text-gray-500 mt-1">Configure global e-commerce rules, fees, and logistics policies</p>
      </div>

      <div className="bg-white rounded-lg p-6 border border-gray-200/90 shadow-2xs">
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-gray-800 mb-1">
                COD Extra Fee (Rs.)
              </label>
              <input
                type="number"
                value={settings.codFee}
                onChange={(e) => setSettings({ ...settings, codFee: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded p-2"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-800 mb-1">
                Free Delivery Threshold (Rs.)
              </label>
              <input
                type="number"
                value={settings.freeDeliveryThreshold}
                onChange={(e) => setSettings({ ...settings, freeDeliveryThreshold: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded p-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-gray-800 mb-1">
                Standard Delivery Fee (Rs.)
              </label>
              <input
                type="number"
                value={settings.defaultDeliveryFee}
                onChange={(e) => setSettings({ ...settings, defaultDeliveryFee: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded p-2"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-800 mb-1">
                Max Order Value for COD (Rs.)
              </label>
              <input
                type="number"
                value={settings.maxCodOrderValue}
                onChange={(e) => setSettings({ ...settings, maxCodOrderValue: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded p-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-gray-800 mb-1">
                Default Return Window (Days)
              </label>
              <input
                type="number"
                value={settings.defaultReturnWindowDays}
                onChange={(e) => setSettings({ ...settings, defaultReturnWindowDays: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded p-2"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-800 mb-1">
                Default Primary Courier
              </label>
              <select
                value={settings.defaultCourier}
                onChange={(e) => setSettings({ ...settings, defaultCourier: e.target.value })}
                className="w-full border border-gray-300 rounded p-2 bg-white"
              >
                <option value="Delhivery">Delhivery</option>
                <option value="Shiprocket">Shiprocket</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t">
            {saved ? (
              <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                Settings saved successfully!
              </span>
            ) : <span />}

            <button
              type="submit"
              className="bg-[#174E37] hover:bg-[#123E2C] text-white px-5 py-2 rounded text-xs font-bold transition-colors shadow-2xs"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
