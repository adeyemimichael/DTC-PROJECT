"use client";

import { useState, useEffect } from "react";
import {
  Calendar,
  Heart,
  Settings,
  MessageCircle,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui";
import { useProfile } from "@/hooks";
import toast from "react-hot-toast";

// ── Types ────────────────────────────────────────────────────────────────────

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
  "reschedule-appointment": {
    id: "reschedule-appointment",
    title: "How do I reschedule an appointment?",
    category: "Appointments",
    readTime: "2 min read",
    intro:
      "Plans changed? You can choose a new time for your consultation from your dashboard.",
    steps: [
      {
        heading: "Open Appointments",
        body: "Select Appointments in the sidebar to see your scheduled consultations.",
      },
      {
        heading: "Find your consultation",
        body: "Locate the appointment you want to change and select Reschedule on its card.",
      },
      {
        heading: "Choose a new date and time",
        body: "Pick an available slot, review the details, and confirm your new appointment time.",
      },
    ],
    tip: {
      heading: "Can't find a suitable time?",
      body: "Contact support for help with your booking. For medical questions, message your doctor.",
    },
    related: [
      { label: "Book a new appointment", articleId: "book-appointment" },
      { label: "Cancel an appointment", articleId: "cancel-appointment" },
      {
        label: "Understand appointment statuses",
        articleId: "appointment-statuses",
      },
    ],
  },
  "find-test-results": {
    id: "find-test-results",
    title: "Where can I find my test results?",
    category: "Medical information",
    readTime: "1 min read",
    intro:
      "Your test results and medical documents are available in the Medical Info section.",
    steps: [
      {
        heading: "Open Medical Info",
        body: "Select Medical Info in the sidebar to access your health records.",
      },
      {
        heading: "Browse your documents",
        body: "Scroll through the list of uploaded documents and select the one you need.",
      },
      {
        heading: "View or download",
        body: "Click on a document to preview it in full, or use the download option to save it.",
      },
    ],
    tip: {
      heading: "Document not showing?",
      body: "Your doctor uploads results after your consultation. Contact support if something is missing.",
    },
    related: [
      { label: "Upload a medical document", articleId: "upload-document" },
      {
        label: "Share records with your doctor",
        articleId: "share-records",
      },
    ],
  },
  "send-message": {
    id: "send-message",
    title: "How do I send a message to my doctor?",
    category: "Messages",
    readTime: "1 min read",
    intro:
      "Need to reach your care team? Here's the quickest way to get in touch.",
    steps: [
      {
        heading: "Go to your Overview",
        body: "Click the Overview page from the sidebar. You'll find a Message button there that lets you quickly contact your doctor.",
      },
      {
        heading: "Click the Message button",
        body: "Hit the Message button on the Overview page. This will take you directly to our Help section.",
      },
      {
        heading: "Use the Contact support form",
        body: "Once in the Help section, click 'Contact support'. Fill in your topic, subject, and message — our team will reply to your email.",
      },
    ],
    tip: {
      heading: "Need urgent help?",
      body: "This form is not monitored for emergencies. For urgent medical issues, contact your local emergency services.",
    },
    related: [
      { label: "Contact support", articleId: "contact-support" },
      { label: "Update your account information", articleId: "update-account" },
    ],
  },
  "update-account": {
    id: "update-account",
    title: "How can I update my account information?",
    category: "Account & settings",
    readTime: "1 min read",
    intro: "Keep your profile up to date from the Settings page.",
    steps: [
      {
        heading: "Open Settings",
        body: "Select Settings in the sidebar at the bottom of the navigation.",
      },
      {
        heading: "Edit your details",
        body: "Update your name, phone number, address, or profile photo.",
      },
      {
        heading: "Save changes",
        body: "Click Save Changes at the bottom of the section to apply your updates.",
      },
    ],
    tip: {
      heading: "Can't change your email?",
      body: "Email changes require identity verification. Contact support if you need help.",
    },
    related: [
      { label: "Change your password", articleId: "change-password" },
      { label: "Delete your account", articleId: "delete-account" },
    ],
  },
};

const TOPICS = [
  {
    icon: <Calendar className="w-5 h-5 text-primary-red" />,
    label: "Appointments",
    description: "Book, reschedule, or cancel a consultation.",
    articleId: "reschedule-appointment",
  },
  {
    icon: <Heart className="w-5 h-5 text-primary-red" />,
    label: "Medical information",
    description: "Find results and manage your health records.",
    articleId: "find-test-results",
  },
  {
    icon: <Settings className="w-5 h-5 text-primary-red" />,
    label: "Account & settings",
    description: "Manage your profile and preferences.",
    articleId: "update-account",
  },
  {
    icon: <MessageCircle className="w-5 h-5 text-primary-red" />,
    label: "Messages",
    description: "Use the Overview page to quickly message your care team.",
    articleId: "send-message",
  },
];

const POPULAR_QUESTIONS = [
  {
    question: "How do I reschedule an appointment?",
    articleId: "reschedule-appointment",
  },
  {
    question: "Where can I find my test results?",
    articleId: "find-test-results",
  },
  {
    question: "How do I send a message to my doctor?",
    articleId: "send-message",
  },
  {
    question: "How can I update my account information?",
    articleId: "update-account",
  },
];

const TOPICS_DROPDOWN = [
  "Appointments",
  "Medical information",
  "Account & settings",
  "Messages",
  "Payments",
  "Other",
];

// ── Sub-components ────────────────────────────────────────────────────────────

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
          <p className="text-sm text-slate-600 leading-relaxed">
            {article.intro}
          </p>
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

export default function HelpPage() {
  const { profile } = useProfile();
  const [view, setView] = useState<View>("home");
  const [currentArticleId, setCurrentArticleId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSending, setIsSending] = useState(false);

  // Contact form state
  const [contactForm, setContactForm] = useState({
    topic: "",
    email: "",
    subject: "",
    message: "",
  });

  useEffect(() => {
    if (profile?.email) {
      setContactForm((prev) =>
        prev.email ? prev : { ...prev, email: profile.email || "" },
      );
    }
  }, [profile?.email]);

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();

    if (
      !contactForm.topic ||
      !contactForm.email.trim() ||
      !contactForm.subject.trim() ||
      !contactForm.message.trim()
    ) {
      toast.error("Please fill in all fields before sending.");
      return;
    }

    setIsSending(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contactForm),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to send support message.");
      }

      toast.success("Message sent! We'll reply to your email shortly.");
      setContactForm({
        topic: "",
        email: profile?.email || "",
        subject: "",
        message: "",
      });
      goHome();
    } catch (err: any) {
      toast.error(err?.message || "Failed to send support message.");
    } finally {
      setIsSending(false);
    }
  }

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
            Find answers and get support for your care journey.
          </p>
        </div>

        {/* Search bar */}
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
        <div className="bg-white rounded-xl border border-slate-100 px-6 py-5">
          <h3 className="text-base font-bold text-primary-deepblue mb-2">
            Popular questions
          </h3>
          <div className="mt-3">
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

        {/* Still need a hand */}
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
            {article.title.replace("How do I ", "").replace("?", "")}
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

            {/* Numbered steps */}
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

            {/* Tip / note */}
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

            {/* Was this helpful */}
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
                        onClick={() =>
                          exists && navigateToArticle(rel.articleId)
                        }
                        className="w-full flex items-center justify-between gap-3 group cursor-pointer disabled:cursor-default disabled:opacity-50"
                      >
                        <span className="text-sm text-slate-700 text-left group-hover:text-primary-deepblue group-disabled:group-hover:text-slate-700 transition-colors">
                          {rel.label}
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 group-hover:text-primary-red group-hover:translate-x-0.5 transition-all group-disabled:group-hover:text-slate-400 group-disabled:group-hover:translate-x-0" />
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
                Send our support team a message about your appointment.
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
    <div className="max-w-6xl mx-auto animate-page-fade ">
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
        <div className="lg:col-span-2 space-y-6 bg-white p-4 rounded-xl ">
          <div>
            <h1 className="text-2xl font-bold text-primary-deepblue">
              Contact support
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Tell us what&apos;s happening and our team will help you find the
              next step.
            </p>
          </div>

          <div className="space-y-5">
            <h2 className="text-base font-bold text-primary-deepblue">
              Send us a message
            </h2>
            <p className="text-xs text-slate-400 -mt-3">
              All fields are required.
            </p>
            <form onSubmit={handleSendMessage} className="space-y-5">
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
                Please don&apos;t include passwords or sensitive medical
                information.
              </p>
            </div>

            {/* Submit row */}
            <div className="flex items-center gap-4">
              <Button
                variant="primary"
                size="md"
                type="submit"
                disabled={isSending}
                className="btn-primary px-7 py-3 rounded-xl text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60"
              >
                {isSending && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSending ? "Sending..." : "Send message"}
              </Button>
              <span className="text-xs text-slate-400">
                Replies will be sent to your email.
              </span>
            </div>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 ">
          

          <div className="space-y-4 bg-white p-4 rounded-xl">
            <h3 className="text-sm font-bold text-primary-deepblue">
            Before you send
          </h3>
            <div>
              <p className="text-sm font-bold text-slate-800">
                Need a quick answer?
              </p>
              <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">
                Browse the help center for appointment, account, and dashboard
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
                Have a medical question?
              </p>
              <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">
                Use Messages to contact your doctor about symptoms, treatment,
                or test results.
              </p>
            </div>
          </div>

          {/* Emergency notice */}
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 space-y-1.5">
            <p className="text-sm font-bold text-primary-red">
              Not for medical emergencies
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              This form is not monitored for emergencies. If you need urgent
              medical help, contact your local emergency services.
            </p>
          </div>
        </aside>
      </div>

      {/* ── Confirmation modal ── */}
          </div>
  );
}
