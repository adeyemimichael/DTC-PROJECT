'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { X, FileText, Printer, Loader2 } from 'lucide-react';
import { categoryLabel, type MedicalDocument } from '@/hooks';
import { getSignedUrl } from '@/lib/utils/storage';

function formatDetails(
  category: string,
  details: Record<string, unknown>,
): string {
  if (!details || typeof details !== 'object') return '';
  switch (category) {
    case 'lab_order': {
      const parts: string[] = [];
      if (details.test_name) parts.push(`Test: ${details.test_name}`);
      if (details.instructions)
        parts.push(`Instructions: ${details.instructions}`);
      return parts.join(' · ');
    }
    case 'prescription': {
      const meds = Array.isArray(details.medications)
        ? (details.medications as string[]).join(', ')
        : String(details.medications ?? '');
      return meds ? `Medications: ${meds}` : '';
    }
    case 'referral': {
      const parts: string[] = [];
      if (details.referred_to)
        parts.push(`Referred to: ${details.referred_to}`);
      if (details.reason) parts.push(`Reason: ${details.reason}`);
      return parts.join(' · ');
    }
    case 'clinical_note':
      return String(details.content ?? '');
    default:
      return Object.values(details).join(' · ');
  }
}

interface MedicalDocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: MedicalDocument | null;
}

export function MedicalDocumentViewerModal({
  isOpen,
  onClose,
  document: doc,
}: MedicalDocumentViewerModalProps) {
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [isLoadingViewerUrl, setIsLoadingViewerUrl] = useState(false);

  useEffect(() => {
    if (!isOpen || !doc) {
      setViewerUrl(null);
      setIsLoadingViewerUrl(false);
      return;
    }
    if (doc.pdf_storage_path) {
      setIsLoadingViewerUrl(true);
      getSignedUrl('medical-documents', doc.pdf_storage_path)
        .then((url) => setViewerUrl(url))
        .catch(() => setViewerUrl(null))
        .finally(() => setIsLoadingViewerUrl(false));
    } else {
      setViewerUrl(null);
    }
  }, [isOpen, doc]);

  if (!isOpen || !doc) return null;

  const detailText =
    doc.details && typeof doc.details === 'object'
      ? formatDetails(doc.category, doc.details as Record<string, unknown>)
      : typeof doc.details === 'string'
      ? doc.details
      : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl p-6 md:p-8 max-w-xl w-full shadow-2xl border border-slate-100 max-h-[70vh] flex flex-col">

        {/* Header */}
        <div className="flex items-start justify-between mb-5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-slate-500" />
            </div>
            <div>
              <h3 className="text-base md:text-lg font-semibold text-slate-900">
                {doc.title || 'Medical document'}
              </h3>
              <p className="text-xs text-slate-500 font-normal mt-0.5">
                {categoryLabel(doc.category)}
                {' · '}
                {doc.clinician?.full_name ?? 'Clinical team'}
                {' · '}
                {doc.created_at
                  ? new Date(doc.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })
                  : '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {viewerUrl && (
              <button
                type="button"
                onClick={() => window.print()}
                title="Print"
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors"
              >
                <Printer className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Document preview area */}
        <div className="flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center min-h-[300px] mb-5">
          {isLoadingViewerUrl ? (
            <div className="flex flex-col items-center gap-2 text-slate-400 text-sm">
              <Loader2 className="w-6 h-6 animate-spin text-primary-blue" />
              Loading document...
            </div>
          ) : viewerUrl ? (
            viewerUrl.toLowerCase().includes('.pdf') ||
            viewerUrl.includes('application/pdf') ||
            doc.pdf_storage_path?.endsWith('.pdf') ? (
              <iframe
                src={viewerUrl}
                title={doc.title ?? 'Medical document'}
                className="w-full h-full min-h-[360px]"
              />
            ) : (
              <div className="relative w-full h-full min-h-[360px]">
                <Image
                  src={viewerUrl}
                  alt={doc.title ?? 'Medical document'}
                  fill
                  className="object-contain"
                />
              </div>
            )
          ) : (
            <div className="flex flex-col items-center gap-2 text-slate-400 text-sm font-normal text-center px-6">
              <FileText className="w-10 h-10 text-slate-300" />
              No file attached to this record.
            </div>
          )}
        </div>

        {/* Details footer */}
        <div className="flex items-center justify-between gap-4 shrink-0">
          <p className="text-xs text-slate-500 font-normal line-clamp-2">
            {detailText}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="bg-primary-blue hover:bg-[#003be6] text-white font-normal px-6 py-2.5 rounded-xl text-sm transition-colors shadow-xs shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
