'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, Upload, CheckCircle2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useMedicalDocuments } from '@/hooks/useMedicalDocuments';
import type { MedicalDocumentCategory, MedicalDocumentStatus } from '@/hooks';

interface AddMedicalNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  patientName: string;
  onSaved?: () => void;
}

const EMPTY_NOTE = {
  title: '',
  category: 'lab_order' as MedicalDocumentCategory,
  test_name: '',
  instructions: '',
  lab_status: 'ordered' as MedicalDocumentStatus,
  medications: '',
  referred_to: '',
  referral_reason: '',
  content: '',
  file: null as File | null,
};

export function AddMedicalNoteModal({
  isOpen,
  onClose,
  patientId,
  patientName,
  onSaved,
}: AddMedicalNoteModalProps) {
  const [noteForm, setNoteForm] = useState(EMPTY_NOTE);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { uploadDocument, isUploading: isUploadingDoc } = useMedicalDocuments();

  useEffect(() => {
    if (isOpen) {
      setNoteForm(EMPTY_NOTE);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!noteForm.title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!noteForm.file) {
      toast.error('Please attach a PDF file');
      return;
    }

    let details: Record<string, unknown> = {};
    if (noteForm.category === 'lab_order') {
      if (!noteForm.test_name.trim()) {
        toast.error('Test name is required for a lab order');
        return;
      }
      details = {
        test_name: noteForm.test_name.trim(),
        instructions: noteForm.instructions.trim(),
      };
    } else if (noteForm.category === 'prescription') {
      if (!noteForm.medications.trim()) {
        toast.error('Medications are required for a prescription');
        return;
      }
      details = {
        medications: noteForm.medications
          .split('\n')
          .map((m) => m.trim())
          .filter(Boolean),
      };
    } else if (noteForm.category === 'referral') {
      if (!noteForm.referred_to.trim() || !noteForm.referral_reason.trim()) {
        toast.error('Referred to and reason are required for a referral');
        return;
      }
      details = {
        referred_to: noteForm.referred_to.trim(),
        reason: noteForm.referral_reason.trim(),
      };
    } else if (noteForm.category === 'clinical_note') {
      if (!noteForm.content.trim()) {
        toast.error('Content is required for a clinical note');
        return;
      }
      details = { content: noteForm.content.trim() };
    }

    const res = await uploadDocument({
      file: noteForm.file,
      patient_id: patientId,
      title: noteForm.title.trim(),
      category: noteForm.category,
      details: details as Parameters<typeof uploadDocument>[0]['details'],
      status:
        noteForm.category === 'lab_order' ? noteForm.lab_status : undefined,
    });

    if (res.success) {
      toast.success(`Medical record added to ${patientName}'s file successfully!`);
      onSaved?.();
      onClose();
    } else {
      toast.error(res.error || 'Upload failed. Please try again.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-2xl p-6 max-w-2xl w-full shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-normal text-slate-900">
            Add Medical File / Note
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            setNoteForm((prev) => ({ ...prev, file: f }));
          }}
        />

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-normal text-slate-600 mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Blood Work Request"
              value={noteForm.title}
              onChange={(e) =>
                setNoteForm((prev) => ({ ...prev, title: e.target.value }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none font-normal"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-normal text-slate-600 mb-1">
              Category *
            </label>
            <select
              value={noteForm.category}
              onChange={(e) =>
                setNoteForm((prev) => ({
                  ...prev,
                  category: e.target.value as MedicalDocumentCategory,
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none bg-white font-normal"
            >
              <option value="lab_order">Lab Order</option>
              <option value="prescription">Prescription</option>
              <option value="referral">Referral</option>
              <option value="clinical_note">Clinical Note</option>
            </select>
          </div>

          {/* Per-category detail fields */}
          {noteForm.category === 'lab_order' && (
            <>
              <div>
                <label className="block text-xs font-normal text-slate-600 mb-1">
                  Test Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Complete Blood Count (CBC)"
                  value={noteForm.test_name}
                  onChange={(e) =>
                    setNoteForm((prev) => ({
                      ...prev,
                      test_name: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none font-normal"
                />
              </div>
              <div>
                <label className="block text-xs font-normal text-slate-600 mb-1">
                  Instructions
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Fasting required for 8 hours"
                  value={noteForm.instructions}
                  onChange={(e) =>
                    setNoteForm((prev) => ({
                      ...prev,
                      instructions: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none resize-none font-normal"
                />
              </div>
              <div>
                <label className="block text-xs font-normal text-slate-600 mb-1">
                  Status *
                </label>
                <select
                  value={noteForm.lab_status}
                  onChange={(e) =>
                    setNoteForm((prev) => ({
                      ...prev,
                      lab_status: e.target.value as MedicalDocumentStatus,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none bg-white font-normal"
                >
                  <option value="ordered">Ordered</option>
                  <option value="result_uploaded">Result Uploaded</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </>
          )}

          {noteForm.category === 'prescription' && (
            <div>
              <label className="block text-xs font-normal text-slate-600 mb-1">
                Medications *{' '}
                <span className="text-slate-400 font-normal">
                  (one per line)
                </span>
              </label>
              <textarea
                rows={4}
                placeholder={
                  'Amoxicillin 500mg — twice daily for 7 days\nIbuprofen 400mg — as needed for pain'
                }
                value={noteForm.medications}
                onChange={(e) =>
                  setNoteForm((prev) => ({
                    ...prev,
                    medications: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none resize-none font-normal"
              />
            </div>
          )}

          {noteForm.category === 'referral' && (
            <>
              <div>
                <label className="block text-xs font-normal text-slate-600 mb-1">
                  Referred To *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Akin — Cardiology"
                  value={noteForm.referred_to}
                  onChange={(e) =>
                    setNoteForm((prev) => ({
                      ...prev,
                      referred_to: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none font-normal"
                />
              </div>
              <div>
                <label className="block text-xs font-normal text-slate-600 mb-1">
                  Reason *
                </label>
                <textarea
                  rows={3}
                  placeholder="Reason for referral..."
                  value={noteForm.referral_reason}
                  onChange={(e) =>
                    setNoteForm((prev) => ({
                      ...prev,
                      referral_reason: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none resize-none font-normal"
                />
              </div>
            </>
          )}

          {noteForm.category === 'clinical_note' && (
            <div>
              <label className="block text-xs font-normal text-slate-600 mb-1">
                Content *
              </label>
              <textarea
                rows={4}
                placeholder="Enter clinical observations, assessment, and plan..."
                value={noteForm.content}
                onChange={(e) =>
                  setNoteForm((prev) => ({ ...prev, content: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#0149ff] focus:outline-none resize-none font-normal"
              />
            </div>
          )}

          {/* PDF upload area */}
          <div>
            <label className="block text-xs font-normal text-slate-600 mb-1">
              PDF Attachment *
            </label>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`w-full border-2 border-dashed rounded-xl p-4 text-center hover:bg-slate-50 transition-colors ${
                noteForm.file
                  ? 'border-emerald-400 bg-emerald-50/30'
                  : 'border-slate-200'
              }`}
            >
              {noteForm.file ? (
                <div className="flex items-center justify-center gap-2 text-emerald-600 text-xs font-normal">
                  <CheckCircle2 className="w-4 h-4" />
                  {noteForm.file.name}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <Upload className="w-5 h-5 text-slate-400" />
                  <span className="text-xs text-slate-600 font-normal">
                    Click to attach a PDF{' '}
                    <span className="text-[#0149ff]">(max 10 MB)</span>
                  </span>
                </div>
              )}
            </button>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-normal text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploadingDoc}
              className="px-5 py-2 text-xs font-normal text-white bg-[#f80400] hover:bg-[#d80300] rounded-xl shadow-xs inline-flex items-center gap-1.5 disabled:opacity-70"
            >
              {isUploadingDoc && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isUploadingDoc ? 'Uploading...' : 'Save Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
