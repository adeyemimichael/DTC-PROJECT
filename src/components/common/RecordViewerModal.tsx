'use client';

import React from 'react';
import Image from 'next/image';
import { X, FileText, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import type { MedicalRecordItem } from '@/data/patientsData';

interface RecordViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: MedicalRecordItem | null;
}

function getPreviewForRecord(fileUrl?: string, title?: string, fileType?: string) {
  if (!fileUrl) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500 text-sm font-normal">
        Preview unavailable
      </div>
    );
  }

  const lowerFileUrl = fileUrl.toLowerCase();
  const isPdf =
    lowerFileUrl.includes('.pdf') || lowerFileUrl.includes('application/pdf');

  if (isPdf) {
    return (
      <iframe
        src={fileUrl}
        title={title || 'Medical document preview'}
        className="w-full h-full min-h-[360px] rounded-2xl bg-white"
      />
    );
  }

  const lowerType = (fileType ?? '').toLowerCase();
  const isVideo =
    lowerType === 'video' ||
    lowerFileUrl.includes('.mp4') ||
    lowerFileUrl.includes('.mov');
  if (isVideo) {
    return (
      <video
        controls
        src={fileUrl}
        className="w-full h-full min-h-[360px] rounded-2xl bg-black"
      />
    );
  }

  const isAudio =
    lowerType === 'audio' ||
    lowerFileUrl.includes('.mp3') ||
    lowerFileUrl.includes('.wav');
  if (isAudio) {
    return (
      <div className="w-full flex flex-col items-center justify-center gap-4 p-8">
        <audio controls src={fileUrl} className="w-full max-w-md" />
        <p className="text-xs text-slate-400 font-normal">{title}</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[360px] rounded-2xl overflow-hidden bg-slate-100">
      <Image
        src={fileUrl}
        alt={title || 'Medical document preview'}
        fill
        className="object-contain"
      />
    </div>
  );
}

export function RecordViewerModal({
  isOpen,
  onClose,
  record,
}: RecordViewerModalProps) {
  if (!isOpen || !record) return null;

  function handlePrint() {
    toast.success('Printing medical document...');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl p-6 md:p-8 max-w-5xl w-full h-full shadow-2xl border border-slate-100/80 animate-scaleUp">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-100/90 border border-slate-200/50 flex items-center justify-center text-slate-600 shrink-0">
              <FileText className="w-5 h-5 text-slate-600" />
            </div>
            <div>
              <h3 className="text-lg md:text-xl font-normal text-slate-900">
                {record.title}
              </h3>
              <p className="text-xs md:text-sm text-slate-500 font-normal mt-0.5">
                {record.type} · {record.date} ·{' '}
                {record.author || 'Emily Rodriguez'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors focus:outline-none"
              title="Print Document"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors focus:outline-none"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Document Preview */}
        <div className="w-full h-[70vh] rounded-2xl border border-slate-200/80 overflow-hidden mb-6 bg-slate-100 shadow-inner flex items-center justify-center">
          {getPreviewForRecord(record.fileUrl, record.title, record.fileType)}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 pt-2">
          <p className="text-xs md:text-sm text-slate-600 font-normal">
            {record.details}
          </p>

          <button
            type="button"
            onClick={onClose}
            className="bg-[#0149ff] hover:bg-blue-700 text-white font-normal px-7 py-2.5 rounded-xl text-sm transition-colors shadow-xs shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
