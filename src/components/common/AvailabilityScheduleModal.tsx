'use client';

import React, { useState, useEffect } from 'react';
import { X, Trash2, Loader2 } from 'lucide-react';
import type { DayAvailability } from '@/hooks/useDoctorAvailability';

interface AvailabilityScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialAvailability: DayAvailability[];
  onSave: (
    availability: DayAvailability[],
  ) => Promise<{ success: boolean }>;
}

export function AvailabilityScheduleModal({
  isOpen,
  onClose,
  initialAvailability,
  onSave,
}: AvailabilityScheduleModalProps) {
  const [tempAvailability, setTempAvailability] = useState<DayAvailability[]>(
    [],
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTempAvailability(JSON.parse(JSON.stringify(initialAvailability)));
      setIsSaving(false);
    }
  }, [isOpen, initialAvailability]);

  if (!isOpen) return null;

  const tempActiveDaysCount = tempAvailability.filter((a) => a.active).length;
  const tempTimeBlocksCount = tempAvailability.reduce(
    (acc, curr) => acc + (curr.active ? curr.slots.length : 0),
    0,
  );

  function handleToggleDay(index: number) {
    setTempAvailability((prev) => {
      const updated = [...prev];
      const dayObj = { ...updated[index] };
      dayObj.active = !dayObj.active;
      if (dayObj.active && dayObj.slots.length === 0) {
        dayObj.slots = [{ start: '8:00 AM', end: '12:00 PM' }];
      }
      updated[index] = dayObj;
      return updated;
    });
  }

  function handleAddBlock(dayIndex: number) {
    setTempAvailability((prev) => {
      const updated = [...prev];
      const dayObj = { ...updated[dayIndex] };
      const lastSlot = dayObj.slots[dayObj.slots.length - 1];
      const newStart = lastSlot ? '1:00 PM' : '9:00 AM';
      const newEnd = lastSlot ? '5:00 PM' : '1:00 PM';
      dayObj.slots = [...dayObj.slots, { start: newStart, end: newEnd }];
      updated[dayIndex] = dayObj;
      return updated;
    });
  }

  function handleRemoveBlock(dayIndex: number, slotIndex: number) {
    setTempAvailability((prev) => {
      const updated = [...prev];
      const dayObj = { ...updated[dayIndex] };
      dayObj.slots = dayObj.slots.filter((_, idx) => idx !== slotIndex);
      updated[dayIndex] = dayObj;
      return updated;
    });
  }

  function handleUpdateSlotTime(
    dayIndex: number,
    slotIndex: number,
    field: 'start' | 'end',
    val: string,
  ) {
    setTempAvailability((prev) => {
      const updated = [...prev];
      const dayObj = { ...updated[dayIndex] };
      const slots = [...dayObj.slots];
      slots[slotIndex] = { ...slots[slotIndex], [field]: val };
      dayObj.slots = slots;
      updated[dayIndex] = dayObj;
      return updated;
    });
  }

  async function handleSave() {
    setIsSaving(true);
    const res = await onSave(tempAvailability);
    setIsSaving(false);
    if (res.success) {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl p-6 md:p-8 max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100">
        {/* Modal Header */}
        <div className="flex items-start justify-between mb-6 pb-2 border-b border-slate-100">
          <div>
            <h3 className="text-xl md:text-2xl font-bold text-slate-900">
              Manage Availability
            </h3>
            <p className="text-xs md:text-sm text-slate-500 font-normal mt-1">
              Toggle days on/off, add multiple time blocks per day, and remove
              slots you&apos;re unavailable for.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg transition-colors focus:outline-none"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Days List (Scrollable Area) */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-4 mb-6">
          {tempAvailability.map((dayItem, idx) => (
            <div
              key={dayItem.day}
              className={`rounded-2xl p-4 md:p-5 transition-all border ${
                dayItem.active
                  ? 'bg-[#f4f4f6] border-slate-200/60'
                  : 'bg-[#fafafa] border-slate-100'
              }`}
            >
              {/* Card Header: Switch + Day Name + Add Block Link */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {/* Custom Toggle Switch */}
                  <button
                    type="button"
                    onClick={() => handleToggleDay(idx)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      dayItem.active ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                        dayItem.active ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>

                  <span
                    className={`text-sm md:text-base font-bold ${
                      dayItem.active ? 'text-slate-900' : 'text-slate-700'
                    }`}
                  >
                    {dayItem.day}
                  </span>
                </div>

                {dayItem.active && (
                  <button
                    type="button"
                    onClick={() => handleAddBlock(idx)}
                    className="text-xs md:text-sm font-semibold text-[#0149ff] hover:text-blue-700 hover:underline transition-colors"
                  >
                    + Add block
                  </button>
                )}
              </div>

              {/* Card Body: Active Time Blocks OR Disabled State Note */}
              {dayItem.active ? (
                <div className="mt-3.5 space-y-2.5">
                  {dayItem.slots.map((slot, sIdx) => (
                    <div
                      key={sIdx}
                      className="bg-white rounded-xl p-3 flex items-center justify-between border border-slate-200/70 shadow-2xs"
                    >
                      <span className="text-xs font-semibold text-slate-400 w-6">
                        #{sIdx + 1}
                      </span>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={slot.start}
                          onChange={(e) =>
                            handleUpdateSlotTime(idx, sIdx, 'start', e.target.value)
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs md:text-sm font-medium text-slate-800 focus:border-[#0149ff] focus:outline-none text-center w-24 md:w-32 bg-white"
                        />
                        <span className="text-slate-400 font-medium text-sm px-1">
                          —
                        </span>
                        <input
                          type="text"
                          value={slot.end}
                          onChange={(e) =>
                            handleUpdateSlotTime(idx, sIdx, 'end', e.target.value)
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs md:text-sm font-medium text-slate-800 focus:border-[#0149ff] focus:outline-none text-center w-24 md:w-32 bg-white"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveBlock(idx, sIdx)}
                        className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                        title="Remove slot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic font-normal mt-2 ml-14">
                  Day is disabled — toggle on to add time blocks.
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-100">
          <span className="text-xs md:text-sm font-medium text-slate-600">
            {tempActiveDaysCount} days active · {tempTimeBlocksCount} time blocks
            total
          </span>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-[#f0f0f2] hover:bg-[#e4e4e7] text-slate-700 text-xs md:text-sm font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-[#f80400] hover:bg-[#d80300] text-white text-xs md:text-sm font-semibold transition-colors shadow-xs inline-flex items-center gap-2 disabled:opacity-70"
            >
              {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isSaving ? 'Saving...' : 'Save Schedule'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
