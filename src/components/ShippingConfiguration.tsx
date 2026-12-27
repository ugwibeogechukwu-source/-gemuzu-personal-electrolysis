import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ShippingRegionZone, ShippingMethodConfig, CurrencyCode } from '../types';
import { COUNTRIES, CURRENCIES } from '../data/initialData';
import {
  Truck,
  Globe,
  Plus,
  Trash2,
  Edit3,
  Check,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  RefreshCw,
  Copy,
  Search,
  X,
  ChevronDown,
  Layers,
  MapPin,
  ExternalLink,
} from 'lucide-react';

export const ShippingConfiguration: React.FC = () => {
  const {
    shippingZones,
    addShippingZone,
    updateShippingZone,
    deleteShippingZone,
    addShippingMethod,
    updateShippingMethod,
    deleteShippingMethod,
    formatPrice,
    showNotification,
    supabaseStatus,
  } = useApp();

  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    shippingZones[0]?.id || 'zone-ng'
  );

  // Zone Creation Modal / State
  const [isAddingZone, setIsAddingZone] = useState(false);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneDesc, setNewZoneDesc] = useState('');

  // Zone Editing State
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [editZoneName, setEditZoneName] = useState('');
  const [editZoneDesc, setEditZoneDesc] = useState('');

  // Country Addition State
  const [countrySearch, setCountrySearch] = useState('');
  const [selectedCountryToAdd, setSelectedCountryToAdd] = useState('');

  // Method Creation Modal / State
  const [isAddingMethod, setIsAddingMethod] = useState(false);
  const [newMethodName, setNewMethodName] = useState('');
  const [newMethodCourier, setNewMethodCourier] = useState('');
  const [newMethodDays, setNewMethodDays] = useState('2 - 4 business days');
  const [newRates, setNewRates] = useState<Record<CurrencyCode, number>>({
    USD: 15,
    GBP: 12,
    NGN: 12000,
    EUR: 14,
    CAD: 20,
  });
  const [newFreeThreshold, setNewFreeThreshold] = useState<Record<CurrencyCode, number>>({
    USD: 200,
    GBP: 160,
    NGN: 180000,
    EUR: 180,
    CAD: 250,
  });

  // Method Editing State
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [editMethodName, setEditMethodName] = useState('');
  const [editMethodCourier, setEditMethodCourier] = useState('');
  const [editMethodDays, setEditMethodDays] = useState('');
  const [editRates, setEditRates] = useState<Record<CurrencyCode, number>>({
    USD: 0,
    GBP: 0,
    NGN: 0,
    EUR: 0,
    CAD: 0,
  });
  const [editFreeThreshold, setEditFreeThreshold] = useState<Record<CurrencyCode, number>>({
    USD: 0,
    GBP: 0,
    NGN: 0,
    EUR: 0,
    CAD: 0,
  });

  // SQL Script Viewer State
  const [showSqlGuide, setShowSqlGuide] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const selectedZone = shippingZones.find((z) => z.id === selectedZoneId) || shippingZones[0];

  // Calculate aggregate stats
  const totalCountriesSupported = new Set(shippingZones.flatMap((z) => z.countries)).size;
  const totalActiveMethods = shippingZones.reduce(
    (acc, z) => acc + z.methods.filter((m) => m.isActive).length,
    0
  );

  // Countries available to add to currently selected zone
  const availableCountries = COUNTRIES.filter(
    (c) => !selectedZone?.countries.includes(c.name)
  ).filter((c) =>
    countrySearch.trim() === ''
      ? true
      : c.name.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const handleCreateZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZoneName.trim()) return;

    addShippingZone({
      name: newZoneName.trim(),
      description: newZoneDesc.trim() || undefined,
      countries: [],
      isActive: true,
      methods: [
        {
          id: `method-${Date.now()}-std`,
          name: 'Standard Tracked Courier',
          code: 'standard',
          courierName: 'Tracked Air Express',
          estimatedDays: '3 - 6 business days',
          rates: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
          freeThreshold: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
          isActive: true,
        },
      ],
    });

    setNewZoneName('');
    setNewZoneDesc('');
    setIsAddingZone(false);
    showNotification('New shipping zone added.');
  };

  const handleStartEditZone = (zone: ShippingRegionZone) => {
    setEditingZoneId(zone.id);
    setEditZoneName(zone.name);
    setEditZoneDesc(zone.description || '');
  };

  const handleSaveEditZone = () => {
    if (!editingZoneId || !editZoneName.trim()) return;
    updateShippingZone(editingZoneId, {
      name: editZoneName.trim(),
      description: editZoneDesc.trim() || undefined,
    });
    setEditingZoneId(null);
    showNotification('Shipping zone updated.');
  };

  const handleAddCountryToZone = (countryName: string) => {
    if (!selectedZone || !countryName) return;
    if (selectedZone.countries.includes(countryName)) return;

    const updated = [...selectedZone.countries, countryName];
    updateShippingZone(selectedZone.id, { countries: updated });
    setSelectedCountryToAdd('');
    setCountrySearch('');
    showNotification(`Added ${countryName} to ${selectedZone.name}.`);
  };

  const handleRemoveCountryFromZone = (countryName: string) => {
    if (!selectedZone) return;
    const updated = selectedZone.countries.filter((c) => c !== countryName);
    updateShippingZone(selectedZone.id, { countries: updated });
    showNotification(`Removed ${countryName} from ${selectedZone.name}.`);
  };

  const handleCreateMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedZone || !newMethodName.trim()) return;

    const code = newMethodName.toLowerCase().includes('priority') || newMethodName.toLowerCase().includes('express')
      ? 'priority'
      : 'standard';

    addShippingMethod(selectedZone.id, {
      name: newMethodName.trim(),
      code,
      courierName: newMethodCourier.trim() || 'DHL Express / Tracked Post',
      estimatedDays: newMethodDays.trim() || '2 - 4 business days',
      rates: newRates,
      freeThreshold: newFreeThreshold,
      isActive: true,
    });

    setNewMethodName('');
    setNewMethodCourier('');
    setIsAddingMethod(false);
    showNotification(`Added "${newMethodName}" to ${selectedZone.name}.`);
  };

  const handleStartEditMethod = (method: ShippingMethodConfig) => {
    setEditingMethodId(method.id);
    setEditMethodName(method.name);
    setEditMethodCourier(method.courierName);
    setEditMethodDays(method.estimatedDays);
    setEditRates({ ...method.rates });
    setEditFreeThreshold(method.freeThreshold ? { ...method.freeThreshold } : { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 });
  };

  const handleSaveEditMethod = () => {
    if (!selectedZone || !editingMethodId || !editMethodName.trim()) return;

    updateShippingMethod(selectedZone.id, editingMethodId, {
      name: editMethodName.trim(),
      courierName: editMethodCourier.trim(),
      estimatedDays: editMethodDays.trim(),
      rates: editRates,
      freeThreshold: editFreeThreshold,
    });

    setEditingMethodId(null);
    showNotification('Shipping method rates and details updated.');
  };

  const shippingSqlScript = `-- =====================================================================
-- GEMUZU SHIPPING CONFIGURATION DATABASE SCHEMA (SUPABASE)
-- Sets up shipping_zones and shipping_methods with Row Level Security (RLS)
-- =====================================================================

-- 1. SHIPPING ZONES TABLE
CREATE TABLE IF NOT EXISTS public.shipping_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  countries TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "shipping_zones_select_public" ON public.shipping_zones;
  DROP POLICY IF EXISTS "shipping_zones_admin_manage" ON public.shipping_zones;
END $$;

CREATE POLICY "shipping_zones_select_public"
  ON public.shipping_zones FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY "shipping_zones_admin_manage"
  ON public.shipping_zones FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 2. SHIPPING METHODS TABLE
CREATE TABLE IF NOT EXISTS public.shipping_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID REFERENCES public.shipping_zones(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  courier_name TEXT NOT NULL,
  estimated_days TEXT NOT NULL,
  rates JSONB NOT NULL DEFAULT '{"USD": 15, "GBP": 12, "NGN": 12000, "EUR": 14, "CAD": 20}'::jsonb,
  free_threshold JSONB DEFAULT '{"USD": 200, "GBP": 150, "NGN": 250000, "EUR": 180, "CAD": 250}'::jsonb,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.shipping_methods ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "shipping_methods_select_public" ON public.shipping_methods;
  DROP POLICY IF EXISTS "shipping_methods_admin_manage" ON public.shipping_methods;
END $$;

CREATE POLICY "shipping_methods_select_public"
  ON public.shipping_methods FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY "shipping_methods_admin_manage"
  ON public.shipping_methods FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());`;

  const copyShippingSql = () => {
    navigator.clipboard.writeText(shippingSqlScript);
    setCopiedSql(true);
    showNotification('Shipping schema SQL copied to clipboard.');
    setTimeout(() => setCopiedSql(false), 2500);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-[#E8E3D7] shadow-pearl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#FAF9F6] border border-[#C5A059] flex items-center justify-center text-[#C5A059]">
              <Truck className="w-4 h-4" />
            </div>
            <h2 className="font-serif text-xl sm:text-2xl text-[#2C2D30] font-normal">
              Worldwide Shipping & Region Configuration
            </h2>
          </div>
          <p className="text-xs text-[#595B64] font-light">
            Define global shipping zones, assign supported countries, configure courier partners, and calibrate multi-currency rates and free shipping thresholds.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSqlGuide(!showSqlGuide)}
            className="px-4 py-2.5 rounded-full text-xs font-semibold bg-[#FAF9F6] border border-[#DCD7CD] text-[#2C2D30] hover:border-[#C5A059] transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#C5A059]" />
            <span>Database Schema SQL</span>
          </button>

          <button
            onClick={() => setIsAddingZone(true)}
            className="px-4 py-2.5 rounded-full text-xs uppercase tracking-wider font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 text-[#E5C07B]" />
            <span>Add Shipping Zone</span>
          </button>
        </div>
      </div>

      {/* Database Schema SQL Guidance Panel */}
      {showSqlGuide && (
        <div className="bg-[#1E1F22] rounded-3xl p-6 text-white border border-[#3E4047] space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#E5C07B]" />
              <h3 className="font-serif text-lg text-white font-normal">
                Supabase Shipping Schema & RLS Policies
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={copyShippingSql}
                className="px-3 py-1.5 rounded-xl bg-[#C5A059] text-[#1E1F22] font-semibold text-xs flex items-center gap-1 cursor-pointer hover:bg-[#E5C07B] transition-colors"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSql ? 'Copied' : 'Copy SQL'}</span>
              </button>
              <button
                onClick={() => setShowSqlGuide(false)}
                className="p-1 text-stone-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-xs text-stone-300 font-light leading-relaxed">
            Run this idempotent SQL script in your Supabase SQL Editor to provision the <code>shipping_zones</code> and <code>shipping_methods</code> relational tables. Public users can query active methods during checkout, while modifications require the authenticated administrator role.
          </p>

          <pre className="p-4 rounded-2xl bg-[#141517] text-[11px] font-mono text-stone-300 overflow-x-auto max-h-56 border border-[#2E3035]">
            {shippingSqlScript}
          </pre>
        </div>
      )}

      {/* Aggregate Statistics Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7] shadow-pearl flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-[#878A94] tracking-wider block">
              Configured Zones
            </span>
            <span className="font-serif text-2xl text-[#2C2D30] font-medium mt-1 block">
              {shippingZones.length} Regions
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FAF9F6] border border-[#E5C07B]/40 flex items-center justify-center text-[#C5A059]">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7] shadow-pearl flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-[#878A94] tracking-wider block">
              Supported Countries
            </span>
            <span className="font-serif text-2xl text-[#2C2D30] font-medium mt-1 block">
              {totalCountriesSupported} Territories
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FAF9F6] border border-[#E5C07B]/40 flex items-center justify-center text-[#C5A059]">
            <Globe className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7] shadow-pearl flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-[#878A94] tracking-wider block">
              Active Courier Methods
            </span>
            <span className="font-serif text-2xl text-[#2C2D30] font-medium mt-1 block">
              {totalActiveMethods} Options
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FAF9F6] border border-[#E5C07B]/40 flex items-center justify-center text-[#C5A059]">
            <Truck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Zone Creation Modal */}
      {isAddingZone && (
        <div className="p-6 rounded-3xl bg-white border border-[#C5A059] shadow-pearl space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg text-[#2C2D30]">
              Create New Shipping Zone
            </h3>
            <button onClick={() => setIsAddingZone(false)} className="text-stone-400 hover:text-stone-700">
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleCreateZone} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                  Zone / Region Name *
                </label>
                <input
                  type="text"
                  required
                  value={newZoneName}
                  onChange={(e) => setNewZoneName(e.target.value)}
                  placeholder="e.g. Middle East & GCC Hub"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30] focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                  Fulfillment Description
                </label>
                <input
                  type="text"
                  value={newZoneDesc}
                  onChange={(e) => setNewZoneDesc(e.target.value)}
                  placeholder="e.g. Express air courier fulfillment from Dubai regional depot"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30] focus:bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddingZone(false)}
                className="px-4 py-2 rounded-full text-xs text-stone-600 hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full text-xs font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-colors"
              >
                Create Shipping Zone
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Main Two-Column Zone & Method Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Zone Selector Navigation */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-5 border border-[#E8E3D7] shadow-pearl space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[#F0EBE1]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#878A94]">
              Shipping Zones ({shippingZones.length})
            </span>
            <span className="text-[10px] text-[#A17D38] font-medium">Select to manage</span>
          </div>

          <div className="space-y-2">
            {shippingZones.map((zone) => {
              const isSelected = zone.id === selectedZoneId;
              return (
                <div
                  key={zone.id}
                  onClick={() => setSelectedZoneId(zone.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#FAF8F3] border-[#C5A059] shadow-xs'
                      : 'bg-white border-[#EAE6DD] hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-xs text-[#2C2D30] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#C5A059]" />
                      <span>{zone.name}</span>
                    </h4>
                    <span
                      className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${
                        zone.isActive
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {zone.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#595B64] mt-1.5 line-clamp-1">
                    {zone.description || 'Configured regional destination.'}
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-[#F0EBE1] flex items-center justify-between text-[10px] text-[#878A94]">
                    <span>{zone.countries.length} countries</span>
                    <span>{zone.methods.length} courier methods</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Zone Detail, Countries & Shipping Methods */}
        {selectedZone && (
          <div className="lg:col-span-8 space-y-6">
            
            {/* Zone Header & Controls */}
            <div className="bg-white rounded-3xl p-6 border border-[#E8E3D7] shadow-pearl space-y-4">
              {editingZoneId === selectedZone.id ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                        Zone Name
                      </label>
                      <input
                        type="text"
                        value={editZoneName}
                        onChange={(e) => setEditZoneName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs font-semibold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                        Description
                      </label>
                      <input
                        type="text"
                        value={editZoneDesc}
                        onChange={(e) => setEditZoneDesc(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingZoneId(null)}
                      className="px-3 py-1.5 rounded-full text-xs text-stone-600 hover:bg-stone-100"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveEditZone}
                      className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059]"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0EBE1]">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-xl text-[#2C2D30]">
                        {selectedZone.name}
                      </h3>
                      <button
                        onClick={() => handleStartEditZone(selectedZone)}
                        className="p-1 text-stone-400 hover:text-[#A17D38]"
                        title="Edit Zone Details"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#595B64] mt-0.5 font-light">
                      {selectedZone.description || 'Configured regional destination.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        updateShippingZone(selectedZone.id, { isActive: !selectedZone.isActive })
                      }
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer border ${
                        selectedZone.isActive
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'
                      }`}
                    >
                      {selectedZone.isActive ? 'Active Zone' : 'Disabled Zone'}
                    </button>

                    {shippingZones.length > 1 && (
                      <button
                        onClick={() => {
                          if (confirm(`Are you sure you want to delete zone "${selectedZone.name}"?`)) {
                            deleteShippingZone(selectedZone.id);
                            setSelectedZoneId(shippingZones[0].id);
                          }
                        }}
                        className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
                        title="Delete Zone"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Supported Countries Section */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2C2D30]">
                    Supported Countries in this Zone ({selectedZone.countries.length})
                  </span>
                  <span className="text-[10px] text-[#878A94]">
                    Customers from these countries will receive the rates below
                  </span>
                </div>

                {/* Country Tags */}
                <div className="flex flex-wrap gap-2">
                  {selectedZone.countries.map((country) => (
                    <span
                      key={country}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30] font-medium"
                    >
                      <Globe className="w-3 h-3 text-[#C5A059]" />
                      <span>{country}</span>
                      <button
                        onClick={() => handleRemoveCountryFromZone(country)}
                        className="text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title={`Remove ${country}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}

                  {selectedZone.countries.length === 0 && (
                    <p className="text-xs text-amber-700 italic">
                      No countries added to this zone yet. Use the dropdown below to assign countries.
                    </p>
                  )}
                </div>

                {/* Add Country Control */}
                <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
                  <div className="relative w-full sm:w-64">
                    <select
                      value={selectedCountryToAdd}
                      onChange={(e) => setSelectedCountryToAdd(e.target.value)}
                      className="w-full appearance-none px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30] pr-8"
                    >
                      <option value="">Select country to add...</option>
                      {availableCountries.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  <button
                    disabled={!selectedCountryToAdd}
                    onClick={() => handleAddCountryToZone(selectedCountryToAdd)}
                    className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] disabled:opacity-40 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Country</span>
                  </button>
                </div>
              </div>

            </div>

            {/* Courier Shipping Methods & Rate Matrix */}
            <div className="bg-white rounded-3xl p-6 border border-[#E8E3D7] shadow-pearl space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#F0EBE1]">
                <div>
                  <h4 className="font-serif text-lg text-[#2C2D30]">
                    Shipping Methods & Cost Matrix
                  </h4>
                  <p className="text-xs text-[#595B64] font-light">
                    Configure delivery tiers, carrier names, and fees per supported international currency.
                  </p>
                </div>

                <button
                  onClick={() => setIsAddingMethod(true)}
                  className="px-3.5 py-2 rounded-full text-xs font-semibold bg-[#FAF9F6] border border-[#DCD7CD] text-[#2C2D30] hover:border-[#C5A059] transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5 text-[#C5A059]" />
                  <span>Add Courier Method</span>
                </button>
              </div>

              {/* Method Creation Form */}
              {isAddingMethod && (
                <form
                  onSubmit={handleCreateMethod}
                  className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#C5A059] space-y-4 animate-in fade-in duration-200"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#E8E3D7]">
                    <span className="font-serif text-base text-[#2C2D30]">
                      New Shipping Method for {selectedZone.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingMethod(false)}
                      className="text-stone-400 hover:text-stone-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                        Method Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={newMethodName}
                        onChange={(e) => setNewMethodName(e.target.value)}
                        placeholder="e.g. DHL Express Priority"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                        Courier Partner
                      </label>
                      <input
                        type="text"
                        value={newMethodCourier}
                        onChange={(e) => setNewMethodCourier(e.target.value)}
                        placeholder="e.g. DHL Express Worldwide"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                        Estimated Delivery
                      </label>
                      <input
                        type="text"
                        value={newMethodDays}
                        onChange={(e) => setNewMethodDays(e.target.value)}
                        placeholder="e.g. 1 - 3 business days"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                      />
                    </div>
                  </div>

                  {/* Multi-Currency Rates Input */}
                  <div className="space-y-2 pt-2 border-t border-[#E8E3D7]">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30] block">
                      Shipping Fee per Currency:
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {(['USD', 'GBP', 'NGN', 'EUR', 'CAD'] as CurrencyCode[]).map((cur) => (
                        <div key={cur} className="space-y-1">
                          <span className="text-[10px] font-medium text-stone-500 uppercase">{cur} Fee</span>
                          <input
                            type="number"
                            min="0"
                            value={newRates[cur] || 0}
                            onChange={(e) =>
                              setNewRates({ ...newRates, [cur]: Number(e.target.value) || 0 })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DCD7CD] text-xs font-semibold text-[#2C2D30]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingMethod(false)}
                      className="px-4 py-2 rounded-full text-xs text-stone-600 hover:bg-stone-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full text-xs font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-colors"
                    >
                      Save Method
                    </button>
                  </div>
                </form>
              )}

              {/* Methods List */}
              <div className="space-y-4">
                {selectedZone.methods.map((method) => {
                  const isEditing = editingMethodId === method.id;

                  if (isEditing) {
                    return (
                      <div
                        key={method.id}
                        className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#C5A059] space-y-4"
                      >
                        <div className="flex items-center justify-between pb-2 border-b border-[#E8E3D7]">
                          <span className="font-semibold text-xs text-[#2C2D30]">
                            Editing {method.name}
                          </span>
                          <button
                            onClick={() => setEditingMethodId(null)}
                            className="text-stone-400 hover:text-stone-700"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                              Method Name
                            </label>
                            <input
                              type="text"
                              value={editMethodName}
                              onChange={(e) => setEditMethodName(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs font-semibold text-[#2C2D30]"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                              Courier
                            </label>
                            <input
                              type="text"
                              value={editMethodCourier}
                              onChange={(e) => setEditMethodCourier(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                              Estimated Days
                            </label>
                            <input
                              type="text"
                              value={editMethodDays}
                              onChange={(e) => setEditMethodDays(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                            />
                          </div>
                        </div>

                        {/* Multi-Currency Cost Inputs */}
                        <div className="space-y-1.5 pt-2 border-t border-[#E8E3D7]">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30] block">
                            Cost per Currency:
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            {(['USD', 'GBP', 'NGN', 'EUR', 'CAD'] as CurrencyCode[]).map((cur) => (
                              <div key={cur} className="space-y-1">
                                <span className="text-[10px] font-medium text-stone-500 uppercase">{cur}</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={editRates[cur] || 0}
                                  onChange={(e) =>
                                    setEditRates({ ...editRates, [cur]: Number(e.target.value) || 0 })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DCD7CD] text-xs font-semibold text-[#2C2D30]"
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                          <button
                            onClick={() => setEditingMethodId(null)}
                            className="px-4 py-2 rounded-full text-xs text-stone-600 hover:bg-stone-100"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleSaveEditMethod}
                            className="px-5 py-2 rounded-full text-xs font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059]"
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={method.id}
                      className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] hover:border-[#C5A059] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs text-[#2C2D30]">
                            {method.name}
                          </span>
                          <span
                            className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${
                              method.isActive
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-stone-100 text-stone-500'
                            }`}
                          >
                            {method.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#595B64]">
                          <span className="flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5 text-[#C5A059]" />
                            {method.courierName}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#C5A059]" />
                            {method.estimatedDays}
                          </span>
                        </div>

                        {/* Price Matrix Preview */}
                        <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px]">
                          {(['USD', 'GBP', 'NGN', 'EUR', 'CAD'] as CurrencyCode[]).map((cur) => {
                            const rate = method.rates[cur] || 0;
                            return (
                              <span
                                key={cur}
                                className="px-2 py-0.5 rounded bg-white border border-[#EAE6DD] text-[#2C2D30] font-mono text-[10px]"
                              >
                                {cur}:{' '}
                                <strong className="text-[#A17D38]">
                                  {rate === 0 ? 'FREE' : formatPrice(rate, cur)}
                                </strong>
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleStartEditMethod(method)}
                          className="p-2 rounded-xl bg-white border border-[#DCD7CD] hover:border-[#C5A059] text-stone-700 hover:text-[#A17D38] transition-colors cursor-pointer shadow-xs"
                          title="Edit Method Rates"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() =>
                            updateShippingMethod(selectedZone.id, method.id, {
                              isActive: !method.isActive,
                            })
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer border ${
                            method.isActive
                              ? 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          {method.isActive ? 'Disable' : 'Enable'}
                        </button>

                        {selectedZone.methods.length > 1 && (
                          <button
                            onClick={() => {
                              if (confirm(`Delete shipping method "${method.name}"?`)) {
                                deleteShippingMethod(selectedZone.id, method.id);
                              }
                            }}
                            className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
                            title="Delete Method"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>

          </div>
        )}

      </div>

    </div>
  );
};
