'use client';

import React, { useState, useEffect } from 'react';
import { X, Trash2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Service, ServiceInput } from '@/hooks/useServices';

interface ServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingService: Service | null;
  onSave: (
    service: Service | null,
    payload: ServiceInput,
  ) => Promise<{ success: boolean; error?: string }>;
  onDelete: (id: string) => Promise<{ success: boolean; error?: string }>;
}

export function ServiceModal({
  isOpen,
  onClose,
  editingService,
  onSave,
  onDelete,
}: ServiceModalProps) {
  const [serviceForm, setServiceForm] = useState({
    name: '',
    description: '',
    duration_minutes: 30,
    price: '',
    currency: 'NGN',
    is_active: true,
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editingService) {
        setServiceForm({
          name: editingService.name ?? '',
          description: editingService.description ?? '',
          duration_minutes: editingService.duration_minutes ?? 30,
          price: String(editingService.price ?? ''),
          currency: editingService.currency ?? 'NGN',
          is_active: editingService.is_active ?? true,
        });
      } else {
        setServiceForm({
          name: '',
          description: '',
          duration_minutes: 30,
          price: '',
          currency: 'NGN',
          is_active: true,
        });
      }
      setIsSaving(false);
    }
  }, [isOpen, editingService]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!serviceForm.name.trim()) {
      toast.error('Service name is required');
      return;
    }
    if (!serviceForm.duration_minutes || serviceForm.duration_minutes <= 0) {
      toast.error('Duration is required');
      return;
    }
    const priceNum = parseFloat(serviceForm.price);
    if (Number.isNaN(priceNum) || priceNum < 0) {
      toast.error('Price must be a valid amount');
      return;
    }

    const payload: ServiceInput = {
      name: serviceForm.name.trim(),
      description: serviceForm.description.trim() || undefined,
      duration_minutes: serviceForm.duration_minutes,
      price: priceNum,
      currency: serviceForm.currency || 'NGN',
      is_active: serviceForm.is_active,
    };

    setIsSaving(true);
    try {
      const res = await onSave(editingService, payload);
      if (res.success) {
        toast.success(
          editingService
            ? 'Service updated successfully!'
            : 'New service added successfully!',
        );
        onClose();
      } else {
        toast.error(res.error || 'Failed to save service');
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!editingService) return;
    const res = await onDelete(editingService.id);
    if (res.success) {
      toast.success('Service removed.');
      onClose();
    } else {
      toast.error(res.error || 'Failed to remove service');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-100 animate-scaleUp">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900">
            {editingService ? 'Edit Service' : 'Add New Service'}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Service Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. General Consultation"
              value={serviceForm.name}
              onChange={(e) =>
                setServiceForm((prev) => ({ ...prev, name: e.target.value }))
              }
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              placeholder="Optional short description"
              value={serviceForm.description}
              onChange={(e) =>
                setServiceForm((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Duration
              </label>
              <select
                value={serviceForm.duration_minutes}
                onChange={(e) =>
                  setServiceForm((prev) => ({
                    ...prev,
                    duration_minutes: parseInt(e.target.value, 10) || 0,
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none bg-white"
              >
                <option value={15}>15 min</option>
                <option value={20}>20 min</option>
                <option value={30}>30 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
                <option value={90}>90 min</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Price
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                placeholder="75"
                value={serviceForm.price}
                onChange={(e) =>
                  setServiceForm((prev) => ({ ...prev, price: e.target.value }))
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Currency
              </label>
              <select
                value={serviceForm.currency}
                onChange={(e) =>
                  setServiceForm((prev) => ({
                    ...prev,
                    currency: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none bg-white"
              >
                <option value="NGN">NGN (₦)</option>
                <option value="USD">USD ($)</option>
                <option value="GBP">GBP (£)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Status
              </label>
              <button
                type="button"
                onClick={() =>
                  setServiceForm((prev) => ({
                    ...prev,
                    is_active: !prev.is_active,
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-medium flex items-center justify-between transition-colors hover:bg-slate-50"
              >
                <span
                  className={
                    serviceForm.is_active ? 'text-emerald-600' : 'text-slate-400'
                  }
                >
                  {serviceForm.is_active ? 'Active' : 'Inactive'}
                </span>
                <span
                  className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                    serviceForm.is_active ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      serviceForm.is_active
                        ? 'translate-x-3.5'
                        : 'translate-x-0.5'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            {editingService ? (
              <button
                type="button"
                onClick={handleDelete}
                className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#0149ff] hover:bg-blue-700 rounded-xl shadow-xs inline-flex items-center gap-1.5 disabled:opacity-70"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSaving ? 'Saving...' : 'Save Service'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
