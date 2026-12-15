"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MailCheck } from "lucide-react";
import { Button } from "@/components/ui";
import { useAuth } from "@/hooks";

export default function ForgotPasswordPage() {
  const { requestPasswordReset, isLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [sentToEmail, setSentToEmail] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    const res = await requestPasswordReset(trimmed);
    if (res?.success) {
      setSentToEmail(trimmed);
    }
  };

  if (sentToEmail) {
    return (
      <div className="max-w-md mx-auto w-full text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-blue-50 text-brand-blue flex items-center justify-center mx-auto">
          <MailCheck className="w-8 h-8" />
        </div>

        <div>
          <h1 className="text-3xl sm:text-[2.25rem] font-bold text-gray-900 tracking-tight mb-3">
            Check Your Email
          </h1>
          <p className="text-secondary-600 text-base leading-relaxed">
            If an account exists for{" "}
            <span className="font-semibold text-gray-900">{sentToEmail}</span>,
            we&apos;ve sent a password reset link. Please check your inbox and
            spam folder.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <Button
            type="button"
            variant="primary"
            disabled={isLoading}
            onClick={() => requestPasswordReset(sentToEmail)}
            className="w-full py-4 rounded-xl text-base font-semibold"
          >
            {isLoading ? "Sending..." : "Resend reset link"}
          </Button>

          <button
            type="button"
            onClick={() => setSentToEmail(null)}
            className="w-full py-2.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
          >
            Try a different email address
          </button>
        </div>

        <div className="flex justify-center pt-2">
          <Link
            href="/user/login"
            className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto w-full">
      <div className="text-center mb-6 sm:mb-10">
        <h1 className="text-3xl sm:text-[2.5rem] font-bold text-gray-900 tracking-tight mb-3">
          Forgot Password
        </h1>
        <p className="text-secondary-600 text-base sm:text-lg px-4">
          Enter your details below for password reset link
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
        <div className="space-y-2">
          <label
            htmlFor="email"
            className="block text-sm font-medium text-gray-900"
          >
            Email Address
          </label>
          <input
            id="email"
            type="email"
            placeholder="e.g john@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3.5 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
            required
          />
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            disabled={isLoading}
            className="w-full py-4 rounded-xl text-base font-semibold flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Sending...
              </>
            ) : (
              "Request link"
            )}
          </Button>
        </div>

        <div className="flex justify-center pt-2">
          <Link
            href="/user/login"
            className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to sign in
          </Link>
        </div>
      </form>
    </div>
  );
}
