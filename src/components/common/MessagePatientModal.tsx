'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { X, Send } from 'lucide-react';
import toast from 'react-hot-toast';

interface MessagePatientModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientName: string;
  patientAvatar?: string;
}

export function MessagePatientModal({
  isOpen,
  onClose,
  patientName,
  patientAvatar,
}: MessagePatientModalProps) {
  const [messageText, setMessageText] = useState('');

  useEffect(() => {
    if (isOpen) setMessageText('');
  }, [isOpen]);

  if (!isOpen) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!messageText.trim()) return;
    toast.success(`Message sent to ${patientName}!`);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-2xl p-6 max-w-lg w-full   shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-100 relative bg-slate-200 flex items-center justify-center text-slate-700 font-medium text-xs">
              {patientAvatar ? (
                <Image
                  src={patientAvatar}
                  alt={patientName}
                  fill
                  className="object-cover"
                />
              ) : (
                <span>{patientName.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div>
              <h3 className="text-base font-normal text-slate-900">
                Message {patientName}
              </h3>
              <p className="text-xs text-slate-400 font-normal">
                Direct Patient Communication
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <textarea
              rows={4}
              required
              placeholder={`Type your message to ${patientName}...`}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none resize-none font-normal"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-normal text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-normal text-white bg-[#0149ff] hover:bg-blue-700 rounded-xl shadow-xs inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Send Message
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
