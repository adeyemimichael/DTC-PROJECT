"use client";

import { useState } from "react";
import {
  CalendarDays,
  Users,
  WalletCards,
  Settings,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  X,
} from "lucide-react";
import { Button } from "@/components/ui";
import toast from "react-hot-toast";

// ── Types ─────────────────────────────────────────────────────────────────────

type View = "home" | "article" | "contact";

interface Article {
  id: string;
  title: string;
  category: string;
  readTime: string;
  intro: string;
  steps: { heading: string; body: string }[];
  tip?: { heading: string; body: string };
  related: { label: string; articleId: string }[];
}

// ── Static content ────────────────────────────────────────────────────────────

const ARTICLES: Record<string, Article> = {
  "approve-appointment": {
    id: "approve-appointment",
    title: "How do I approve an appointment?",
    category: "Appointments",
    readTime: "2 min read",
    intro:
      "When a patient books a consultation, it arrives as a pending request. You review it and confirm with a meeting link before it becomes active.",
    steps: [
      {
        heading: "Open Appointments",
        body: "Select Appointments in the sidebar to see all pending and upcoming consultations.",
      },
      {
        heading: "Find the pending request",
        body: "Filter by 'Pending' or look for the amber Pending Approval badge on the appointment card.",
      },
      {
        heading: "Click Approve",
        body: "Open the appointment details or click the Approve button directly on the card.",
      },
      {
        heading: "Add a meeting link and confirm",
        body: "Paste your Google Meet or Zoom link in the approval modal. The patient receives it immediately after you confirm.",
      },
    ],
    tip: {
      heading: "Using a default meeting link?",
      body: "Set a default Meet link in Settings → Meeting Link. It pre-fills in every approval modal so you don't have to paste it each time.",
    },
    related: [
      { label: "Decline an appointment", articleId: "decline-appointment" },
      { label: "Reschedule a consultation", articleId: "reschedule-appointment" },
      { label: "Update your meeting link", articleId: "update-meeting-link" },
    ],
  },
  "decline-appointment": {
    id: "decline-appointment",
    title: "How do I decline an appointment?",
    category: "Appointments",
    readTime: "1 min read",
    intro:
      "If you are unavailable or the appointment is not appropriate, you can decline it with a reason so the patient knows what to do next.",
    steps: [
      {
        heading: "Open the appointment",
        body: "Go to Appointments and open the pending request you want to decline.",
      },
      {
        heading: "Click Decline",
        body: "Select Decline from the appointment details or action menu.",
      },
      {
        heading: "Provide a reason",
        body: "Enter a brief reason. The patient receives it by notification and email so they can rebook or contact you.",
      },
    ],
    tip: {
      heading: "Tip",
      body: "Always include a reason — it helps patients understand what to do next and reduces follow-up messages.",
    },
    related: [
      { label: "Approve an appointment", articleId: "approve-appointment" },
      { label: "Reschedule a consultation", articleId: "reschedule-appointment" },
    ],
  },
  "reschedule-appointment": {
    id: "reschedule-appointment",
    title: "How do I reschedule a consultation?",
    category: "Appointments",
    readTime: "1 min read",
    intro:
      "You can move a confirmed appointment to a new date and time directly from the Appointments page.",
    steps: [
      {
        heading: "Open the appointment",
        body: "Find the appointment you need to reschedule in the Appointments list.",
      },
      {
        heading: "Select Reschedule",
        body: "Click Reschedule in the appointment details panel. A date-time picker opens.",
      },
      {
        heading: "Choose a new slot",
        body: "Pick an available slot that fits your schedule. The patient is notified of the change automatically.",
      },
    ],
    tip: {
      heading: "Only confirmed appointments can be rescheduled",
      body: "Pending or declined appointments must be approved first, or you can ask the patient to rebook.",
    },
    related: [
      { label: "Approve an appointment", articleId: "approve-appointment" },
      { label: "Complete a consultation", articleId: "complete-consultation" },
    ],
  },
  "complete-consultation": {
    id: "complete-consultation",
    title: "How do I mark a consultation as complete?",
    category: "Appointments",
    readTime: "2 min read",
    intro:
      "After a consultation ends, mark it complete and add your clinical notes. This saves the notes to the patient's medical file.",
    steps: [
      {
        heading: "Find the confirmed appointment",
        body: "Go to Appointments and locate the consultation that just ended.",
      },
      {
        heading: "Click Complete",
        body: "Select Complete Appointment from the details panel.",
      },
      {
        heading: "Write your consultation notes",
        body: "Enter your clinical observations, assessment, and plan. These are attached to the patient's medical record.",
      },
      {
        heading: "Confirm",
        body: "Click Confirm to finalise. The patient receives a notification that their notes are available.",
      },
    ],
    tip: {
      heading: "Notes are stored permanently",
      body: "Consultation notes are saved to the patient's medical documents and are visible to them in their Medical Info section.",
    },
    related: [
      { label: "Add a medical note", articleId: "add-medical-note" },
      { label: "View patient records", articleId: "view-patient-records" },
    ],
  },
  "add-medical-note": {
    id: "add-medical-note",
    title: "How do I add a medical note or file to a patient?",
    category: "Patients",
    readTime: "2 min read",
    intro:
      "You can upload lab orders, prescriptions, referrals, or clinical notes to any patient's file at any time.",
    steps: [
      {
        heading: "Open the patient's profile",
        body: "Go to Patients and select the patient you want to update.",
      },
      {
        heading: "Click Add Medical File",
        body: "Select Add Medical File / Note from the patient's detail page.",
      },
      {
        heading: "Choose the category",
        body: "Select Lab Order, Prescription, Referral, or Clinical Note depending on what you're adding.",
      },
      {
        heading: "Fill in the details and attach a PDF",
        body: "Complete the required fields and upload the PDF document. Click Save Record when done.",
      },
    ],
    tip: {
      heading: "PDF only",
      body: "Medical notes only accept PDF files up to 10 MB. Convert documents before uploading if needed.",
    },
    related: [
      { label: "View patient records", articleId: "view-patient-records" },
      { label: "Complete a consultation", articleId: "complete-consultation" },
    ],
  },
  "view-patient-records": {
    id: "view-patient-records",
    title: "How do I view a patient's records and vitals?",
    category: "Patients",
    readTime: "1 min read",
    intro:
      "Full patient history — vitals, documents, and past consultations — is available from the Patients section.",
    steps: [
      {
        heading: "Go to Patients",
        body: "Select Patients in the sidebar to see all registered patients.",
      },
      {
        heading: "Open a patient profile",
        body: "Click the patient's name or row to open their full profile.",
      },
      {
        heading: "Browse vitals and documents",
        body: "The profile shows vital signs history, medical documents, and past appointment notes all in one place.",
      },
    ],
    tip: {
      heading: "Appointment approval panel",
      body: "When approving an appointment, the approval modal also shows the patient's latest vitals and uploaded records so you don't need to leave the approval flow.",
    },
    related: [
      { label: "Add a medical note", articleId: "add-medical-note" },
      { label: "Approve an appointment", articleId: "approve-appointment" },
    ],
  },
  "update-meeting-link": {
    id: "update-meeting-link",
    title: "How do I update my default meeting link?",
    category: "Settings",
    readTime: "1 min read",
    intro:
      "Setting a default meeting link means it pre-fills automatically every time you approve an appointment.",
    steps: [
      {
        heading: "Open Settings",
        body: "Select Settings in the sidebar at the bottom of the navigation.",
      },
      {
        heading: "Find Meeting Link",
        body: "Scroll to the Meeting Link section.",
      },
      {
        heading: "Paste your link and save",
        body: "Enter your Google Meet or Zoom URL and click Save Changes.",
      },
    ],
    tip: {
      heading: "You can still override it per appointment",
      body: "The default link pre-fills in the approval modal, but you can edit it for individual appointments before confirming.",
    },
    related: [
      { label: "Approve an appointment", articleId: "approve-appointment" },
      { label: "Update your profile", articleId: "update-profile" },
    ],
  },
  "update-profile": {
    id: "update-profile",
    title: "How do I update my profile information?",
    category: "Settings",
    readTime: "1 min read",
    intro:
      "Keep your credentials, contact details, and profile photo up to date from the Settings page.",
    steps: [
      {
        heading: "Open Settings",
        body: "Select Settings in the sidebar.",
      },
      {
        heading: "Edit Account Information",
        body: "Update your name, specialty, medical license, experience, qualifications, phone, or email.",
      },
      {
        heading: "Upload a profile photo",
        body: "Click Upload Photo next to your avatar. Supported formats are JPEG and PNG.",
      },
      {
        heading: "Save changes",
        body: "Click Save Changes at the bottom of the Account Information section.",
      },
    ],
    tip: {
      heading: "Photo uploads",
      body: "If your photo doesn't update after saving, refresh the page. The image is stored securely and signed on each load.",
    },
    related: [
      { label: "Update your meeting link", articleId: "update-meeting-link" },
      { label: "Change your password", articleId: "change-password" },
    ],
  },
  "change-password": {
    id: "change-password",
    title: "How do I change my password?",
    category: "Settings",
    readTime: "1 min read",
    intro: "You can update your password at any time from the Settings page.",
    steps: [
      {
        heading: "Open Settings",
        body: "Select Settings in the sidebar.",
      },
      {
        heading: "Click Change Password",
        body: "Find the Password section and click the Change Password button.",
      },
      {
        heading: "Enter current and new password",
        body: "Type your current password, then your new one. The new password must be at least 8 characters with one uppercase letter and one number.",
      },
      {
        heading: "Confirm",
        body: "Click Update Password. You'll remain logged in.",
      },
    ],
    tip: {
      heading: "Forgot your password?",
      body: "Log out and use the Forgot Password link on the login page to reset it via email.",
    },
    related: [
      { label: "Update your profile", articleId: "update-profile" },
    ],
  },
};

const TOPICS = [
  {
    icon: <CalendarDays className="w-5 h-5 text-primary-red" />,
    label: "Appointments",
    description: "Approve, decline, reschedule, and complete consultations.",
    articleId: "approve-appointment",
  },
  {
    icon: <Users className="w-5 h-5 text-primary-red" />,
    label: "Patients",
    description: "View records, vitals, and add medical notes.",
    articleId: "view-patient-records",
  },
  {
    icon: <WalletCards className="w-5 h-5 text-primary-red" />,
    label: "Payments & Revenue",
    description: "Track earnings and monthly revenue.",
    articleId: "approve-appointment",
  },
  {
    icon: <Settings className="w-5 h-5 text-primary-red" />,
    label: "Settings",
    description: "Update your profile, availability, and meeting link.",
    articleId: "update-profile",
  },
];

const POPULAR_QUESTIONS = [
  { question: "How do I approve an appointment?", articleId: "approve-appointment" },
  { question: "How do I add a medical note to a patient?", articleId: "add-medical-note" },
  { question: "How do I reschedule a consultation?", articleId: "reschedule-appointment" },
  { question: "How do I update my default meeting link?", articleId: "update-meeting-link" },
  { question: "How do I mark a consultation as complete?", articleId: "complete-consultation" },
];

const TOPICS_DROPDOWN = [
  "Appointments",
  "Patients",
  "Payments & Revenue",
  "Settings & Profile",
  "Technical issue",
  "Other",
];

// ── Accordion row ─────────────────────────────────────────────────────────────

function AccordionRow({
  question,
  articleId,
  onNavigate,
}: {
  question: string;
  articleId: string;
  onNavigate: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const article = ARTICLES[articleId];

  return (
    <div className="border-b border-slate-100 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between py-4 text-left gap-4 cursor-pointer group"
      >
        <span className="text-sm font-semibold text-slate-800 group-hover:text-primary-deepblue transition-colors">
          {question}
        </span>
        {open ? (
          <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
        )}
      </button>

      {open && article && (
        <div className="pb-4 space-y-3">
          <p className="text-sm text-slate-600 leading-relaxed">{article.intro}</p>
          <button
            type="button"
            onClick={() => onNavigate(articleId)}
            className="text-sm font-semibold text-primary-red hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Read full article <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function DoctorHelpPage() {
  const [view, setView] = useState<View>("home");
  const [currentArticleId, setCurrentArticleId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [contactForm, setContactForm] = useState({
    topic: "",
    email: "",
    subject: "",
    message: "",
  });

  function navigateToArticle(id: string) {
    setCurrentArticleId(id);
    setView("article");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function navigateToContact() {
    setView("contact");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goHome() {
    setView("home");
    setCurrentArticleId(null);
  }

  function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    toast.success("Message sent! We'll reply to your email shortly.");
    setContactForm({ topic: "", email: "", subject: "", message: "" });
    goHome();
  }

  const article = currentArticleId ? ARTICLES[currentArticleId] : null;

  // ── Home view ──────────────────────────────────────────────────────────────
  if (view === "home") {
    return (
      <div className="max-w-6xl mx-auto space-y-8 animate-page-fade">
        {/* Header */}
        <div>
          <h2 className="text-xl lg:text-2xl font-bold text-primary-deepblue tracking-tight">
            How can we help you?
          </h2>
          <p className="text-sm text-primary-gray mt-1 font-semibold">
            Find answers and guidance for managing your clinic dashboard.
          </p>
        </div>

        {/* Search */}
        <div className="flex gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search help articles, topics, or questions"
            className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-primary-blue focus:ring-1 focus:ring-primary-blue focus:outline-none transition-all"
          />
          <Button
            variant="primary"
            size="md"
            className="btn-primary px-6 py-3 rounded-xl text-sm font-bold"
          >
            Search
          </Button>
        </div>

        {/* Browse by topic */}
        <div>
          <h3 className="text-base font-bold text-primary-deepblue mb-4">
            Browse by topic
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {TOPICS.map((topic) => (
              <button
                key={topic.label}
                type="button"
                onClick={() => navigateToArticle(topic.articleId)}
                className="text-left p-4 rounded-xl border border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm transition-all cursor-pointer group"
              >
                <div className="mb-3">{topic.icon}</div>
                <p className="text-sm font-bold text-primary-deepblue group-hover:text-primary-red transition-colors">
                  {topic.label}
                </p>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {topic.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Popular questions */}
        <div>
          <h3 className="text-base font-bold text-primary-deepblue mb-2">
            Popular questions
          </h3>
          <div className="bg-white rounded-xl border border-slate-100 px-6 py-5">
            <div className="mt-1">
              {POPULAR_QUESTIONS.map((q) => (
                <AccordionRow
                  key={q.articleId}
                  question={q.question}
                  articleId={q.articleId}
                  onNavigate={navigateToArticle}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Still need help */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-slate-100 rounded-xl px-6 py-5 bg-white">
          <div>
            <p className="text-sm font-bold text-primary-deepblue">
              Still need a hand?
            </p>
            <p className="text-sm text-slate-500 mt-0.5">
              Our support team can help with dashboard and account questions.
            </p>
          </div>
          <Button
            variant="primary"
            size="md"
            onClick={navigateToContact}
            className="btn-primary px-6 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap"
          >
            Contact support
          </Button>
        </div>
      </div>
    );
  }

  // ── Article view ───────────────────────────────────────────────────────────
  if (view === "article" && article) {
    return (
      <div className="max-w-6xl mx-auto animate-page-fade">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm mb-8 flex-wrap">
          <button
            type="button"
            onClick={goHome}
            className="font-semibold text-primary-red hover:underline cursor-pointer"
          >
            Help center
          </button>
          <span className="text-slate-300">/</span>
          <span className="text-slate-500">{article.category}</span>
          <span className="text-slate-300">/</span>
          <span className="text-slate-500 truncate max-w-[200px]">
            {article.title}
          </span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 p-6 lg:p-8 space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-primary-deepblue">
                {article.title}
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                {article.category} · {article.readTime}
              </p>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">
              {article.intro}
            </p>

            <ol className="space-y-5">
              {article.steps.map((step, i) => (
                <li key={i} className="flex gap-4">
                  <span className="shrink-0 w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-primary-deepblue">
                      {step.heading}
                    </p>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            {article.tip && (
              <div className="border-l-4 border-slate-200 pl-4">
                <p className="text-sm font-bold text-slate-700">
                  {article.tip.heading}
                </p>
                <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">
                  {article.tip.body}
                </p>
              </div>
            )}

            <div className="flex items-center gap-4 pt-2 border-t border-slate-100">
              <span className="text-sm text-slate-600">Was this helpful?</span>
              <Button
                variant="outline"
                size="sm"
                className="px-5 py-2 rounded-lg text-sm font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                Yes
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="px-5 py-2 rounded-lg text-sm font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                No
              </Button>
            </div>
          </div>

          {/* Sidebar */}
          <aside className="space-y-4">
            {/* Related articles */}
            <div className="bg-white rounded-xl border border-slate-100 p-5">
              <h3 className="text-sm font-bold text-primary-deepblue mb-3">
                Related articles
              </h3>
              <ul className="space-y-3">
                {article.related.map((rel) => {
                  const exists = !!ARTICLES[rel.articleId];
                  return (
                    <li key={rel.articleId}>
                      <button
                        type="button"
                        disabled={!exists}
                        onClick={() => exists && navigateToArticle(rel.articleId)}
                        className="w-full flex items-center justify-between gap-3 group cursor-pointer disabled:cursor-default disabled:opacity-50"
                      >
                        <span className="text-sm text-slate-700 text-left group-hover:text-primary-deepblue transition-colors">
                          {rel.label}
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 group-hover:text-primary-red group-hover:translate-x-0.5 transition-all" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Need more help */}
            <div className="bg-white rounded-xl border border-slate-100 p-5 space-y-2">
              <div className="flex items-center gap-2 text-slate-400">
                <HelpCircle className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-primary-deepblue">
                Need more help?
              </p>
              <p className="text-sm text-slate-500 leading-relaxed">
                Contact our support team for dashboard and account assistance.
              </p>
              <Button
                variant="primary"
                size="md"
                onClick={navigateToContact}
                className="btn-primary w-full mt-2 py-3 rounded-xl text-sm font-bold"
              >
                Contact support
              </Button>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // ── Contact view ───────────────────────────────────────────────────────────
  return (
    <div className="max-w-6xl mx-auto animate-page-fade">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm mb-8">
        <button
          type="button"
          onClick={goHome}
          className="font-semibold text-primary-red hover:underline cursor-pointer"
        >
          Help center
        </button>
        <span className="text-slate-300">/</span>
        <span className="text-slate-500">Contact support</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Form */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 p-6 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-primary-deepblue">
              Contact support
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Tell us what&apos;s happening and our team will help you find the
              next step.
            </p>
          </div>

          <div className="space-y-1">
            <h2 className="text-base font-bold text-primary-deepblue">
              Send us a message
            </h2>
            <p className="text-xs text-slate-400">All fields are required.</p>
          </div>

          <form onSubmit={handleSendMessage} className="space-y-5">
            {/* Topic + Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Topic
                </label>
                <div className="relative">
                  <select
                    value={contactForm.topic}
                    onChange={(e) =>
                      setContactForm((p) => ({ ...p, topic: e.target.value }))
                    }
                    className="w-full appearance-none px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 bg-white focus:border-primary-blue focus:ring-1 focus:ring-primary-blue focus:outline-none transition-all pr-10"
                  >
                    <option value="" disabled>
                      Select a topic
                    </option>
                    {TOPICS_DROPDOWN.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Email address
                </label>
                <input
                  type="email"
                  value={contactForm.email}
                  onChange={(e) =>
                    setContactForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:border-primary-blue focus:ring-1 focus:ring-primary-blue focus:outline-none transition-all"
                />
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Subject
              </label>
              <input
                type="text"
                value={contactForm.subject}
                onChange={(e) =>
                  setContactForm((p) => ({ ...p, subject: e.target.value }))
                }
                placeholder="A short summary of your issue"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:border-primary-blue focus:ring-1 focus:ring-primary-blue focus:outline-none transition-all"
              />
            </div>

            {/* Message */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Message
              </label>
              <textarea
                rows={6}
                value={contactForm.message}
                onChange={(e) =>
                  setContactForm((p) => ({ ...p, message: e.target.value }))
                }
                placeholder="Describe the issue and any steps you've already tried."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:border-primary-blue focus:ring-1 focus:ring-primary-blue focus:outline-none transition-all resize-none"
              />
              <p className="text-xs text-slate-400 mt-1.5">
                Please don&apos;t include passwords or sensitive patient
                information.
              </p>
            </div>

            {/* Submit */}
            <div className="flex items-center gap-4">
              <Button
                variant="primary"
                size="md"
                type="submit"
                className="btn-primary px-7 py-3 rounded-xl text-sm font-bold"
              >
                Send message
              </Button>
              <span className="text-xs text-slate-400">
                Replies will be sent to your email.
              </span>
            </div>
          </form>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-100 p-5 space-y-4">
            <h3 className="text-sm font-bold text-primary-deepblue">
              Before you send
            </h3>
            <div>
              <p className="text-sm font-bold text-slate-800">
                Need a quick answer?
              </p>
              <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">
                Browse the help center for appointment, patient, and dashboard
                guidance.
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">
                Having a technical issue?
              </p>
              <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">
                Include what you were trying to do and any error message you
                saw.
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">
                Patient data questions?
              </p>
              <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">
                For questions about a specific patient record, include the
                patient ID (not their name) in your message.
              </p>
            </div>
          </div>

          {/* Notice */}
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 space-y-1.5">
            <p className="text-sm font-bold text-primary-red">
              Not for patient emergencies
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              This form is for dashboard and account support only. For clinical
              or patient emergencies, follow your clinic&apos;s emergency
              protocol.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
