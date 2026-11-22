"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import toast from "react-hot-toast";
import {
  Clock,
  Plus,
  Video,
  Upload,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  useServices,
  useDoctorAvailability,
  type Service,
  type DayAvailability,
} from "@/hooks";
import { useDoctorSettingsModals } from "@/context/DoctorSettingsModalsContext";
import type { ServiceInput } from "@/hooks/useServices";

export default function DoctorSettingsPage() {
  // 1. Account Information State
  const [accountInfo, setAccountInfo] = useState({
    firstName: "Dr. Stephen",
    lastName: "Adeyemi",
    email: "dr.adeyemi@duromsclinic.com",
    phone: "+1 (312) 555-0100",
    specialty: "Internal Medicine",
    license: "IL-MD-094721",
    experience: "18+ years",
    qualifications: "M.D. Royal College of Physicians (UK)",
    avatar: "/images/stephen.jpg",
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB");
      return;
    }

    try {
      // Convert to base64
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Url = reader.result as string;

        // Update local state immediately
        setAccountInfo((prev) => ({ ...prev, avatar: base64Url }));

        try {
          const response = await fetch("/api/profiles/me", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ avatar_url: base64Url }),
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error || "Failed to save avatar");
          }

          toast.success("Profile photo updated successfully!");
        } catch (apiError: any) {
          console.error("API error:", apiError);
          toast.error(apiError.message || "Failed to save photo to server");
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Avatar upload error:", error);
      toast.error("Failed to upload photo");
    }
  };

  const handleSaveAccountInfo = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await fetch("/api/profiles/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: `${accountInfo.firstName} ${accountInfo.lastName}`.trim(),
          phone: accountInfo.phone,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to update account information");
      }

      toast.success("Account information updated successfully!");
    } catch (error: any) {
      console.error("Update error:", error);
      toast.error(error.message || "Failed to update account information");
    }
  };

  // 2. Services & Pricing State
  const {
    services,
    isLoadingServices,
    servicesError,
    createService,
    updateService,
    deleteService,
  } = useServices();

  const {
    openServiceModal,
    openScheduleModal,
    openChangePasswordModal,
  } = useDoctorSettingsModals();

  // Service modal is opened via context — the page provides the save/delete
  // callbacks that use the page's useServices hook instance so the services
  // list auto-refreshes after create/update/delete.
  const handleServiceSave = async (
    service: Service | null,
    payload: ServiceInput,
  ): Promise<{ success: boolean }> => {
    if (service) {
      return await updateService(service.id, payload);
    }
    return await createService(payload);
  };

  const handleServiceDelete = async (
    id: string,
  ): Promise<{ success: boolean }> => {
    return await deleteService(id);
  };

  // 3. Weekly Availability State
  const {
    availability,
    isLoading: isLoadingAvailability,
    isSaving: isSavingAvailability,
    saveAvailability,
  } = useDoctorAvailability();

  // Schedule modal is opened via context — the page provides the save
  // callback that uses the page's useDoctorAvailability hook instance.
  const handleScheduleSave = async (
    newAvailability: DayAvailability[],
  ): Promise<{ success: boolean }> => {
    return await saveAvailability(newAvailability);
  };

  // Calculate stats for availability
  const activeDaysCount = availability.filter((a) => a.active).length;
  const timeBlocksCount = availability.reduce(
    (acc, curr) => acc + (curr.active ? curr.slots.length : 0),
    0,
  );

  // 4. Meeting Link State
  const [meetingLink, setMeetingLink] = useState(
    "https://meet.google.com/dr-adeyemi-consult",
  );

  const handleSaveMeetingLink = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Meeting link saved successfully!");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Toast Notification */}
      {/* Hidden File Input for Avatar */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleAvatarChange}
        accept="image/*"
        className="hidden"
      />

      {/* CARD 1: Account Information */}
      <section className="bg-white rounded-2xl p-6 md:p-8 border border-slate-100 shadow-xs">
        <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-6">
          Account Information
        </h2>

        <form onSubmit={handleSaveAccountInfo} className="space-y-6">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start">
            {/* Avatar Column */}
            <div className="flex flex-col items-center shrink-0 mx-auto md:mx-0">
              <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-slate-100 shadow-inner group">
                <Image
                  src={accountInfo.avatar}
                  alt={accountInfo.firstName}
                  fill
                  className="object-cover"
                />
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 text-xs md:text-sm font-semibold text-[#0149ff] hover:text-blue-700 hover:underline transition-colors focus:outline-none"
              >
                Change Photo
              </button>
            </div>

            {/* Form Fields Column */}
            <div className="flex-1 w-full space-y-4">
              {/* Row 1: First Name & Last Name */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={accountInfo.firstName}
                    onChange={(e) =>
                      setAccountInfo((prev) => ({
                        ...prev,
                        firstName: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm md:text-base font-normal focus:border-[#0149ff] focus:ring-1 focus:ring-[#0149ff] focus:outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={accountInfo.lastName}
                    onChange={(e) =>
                      setAccountInfo((prev) => ({
                        ...prev,
                        lastName: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm md:text-base font-normal focus:border-[#0149ff] focus:ring-1 focus:ring-[#0149ff] focus:outline-none transition-all"
                  />
                </div>
              </div>

              {/* Row 2: Email Address */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={accountInfo.email}
                  onChange={(e) =>
                    setAccountInfo((prev) => ({
                      ...prev,
                      email: e.target.value,
                    }))
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm md:text-base font-normal focus:border-[#0149ff] focus:ring-1 focus:ring-[#0149ff] focus:outline-none transition-all"
                />
              </div>

              {/* Row 3: Phone Number & Specialty */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={accountInfo.phone}
                    onChange={(e) =>
                      setAccountInfo((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm md:text-base font-normal focus:border-[#0149ff] focus:ring-1 focus:ring-[#0149ff] focus:outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Specialty
                  </label>
                  <input
                    type="text"
                    value={accountInfo.specialty}
                    onChange={(e) =>
                      setAccountInfo((prev) => ({
                        ...prev,
                        specialty: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm md:text-base font-normal focus:border-[#0149ff] focus:ring-1 focus:ring-[#0149ff] focus:outline-none transition-all"
                  />
                </div>
              </div>

              {/* Row 4: Medical License & Experience */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Medical License
                  </label>
                  <input
                    type="text"
                    value={accountInfo.license}
                    onChange={(e) =>
                      setAccountInfo((prev) => ({
                        ...prev,
                        license: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm md:text-base font-normal focus:border-[#0149ff] focus:ring-1 focus:ring-[#0149ff] focus:outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Experience
                  </label>
                  <input
                    type="text"
                    value={accountInfo.experience}
                    onChange={(e) =>
                      setAccountInfo((prev) => ({
                        ...prev,
                        experience: e.target.value,
                      }))
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm md:text-base font-normal focus:border-[#0149ff] focus:ring-1 focus:ring-[#0149ff] focus:outline-none transition-all"
                  />
                </div>
              </div>

              {/* Row 5: Qualifications */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Qualifications
                </label>
                <input
                  type="text"
                  value={accountInfo.qualifications}
                  onChange={(e) =>
                    setAccountInfo((prev) => ({
                      ...prev,
                      qualifications: e.target.value,
                    }))
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm md:text-base font-normal focus:border-[#0149ff] focus:ring-1 focus:ring-[#0149ff] focus:outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="bg-[#f80400] hover:bg-[#d80300] text-white px-7 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-xs active:scale-[0.99]"
            >
              Save Changes
            </button>
          </div>
        </form>
      </section>

      {/* CARD 2: Services & Pricing */}
      <section className="bg-white rounded-2xl p-6 md:p-8 border border-slate-100 shadow-xs">
        <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-5">
          Services & Pricing
        </h2>

        <div className="space-y-3 mb-5">
          {servicesError ? (
            <div className="py-8 text-center text-rose-500 text-sm font-normal flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {servicesError}
            </div>
          ) : isLoadingServices ? (
            <div className="py-8 text-center text-slate-400 text-sm font-normal flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#0149ff]" />
              Loading services...
            </div>
          ) : services.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-sm font-normal">
              No services yet. Add your first service charges.
            </div>
          ) : (
            services.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-4 rounded-xl bg-slate-50/70 border border-slate-100 hover:border-slate-200 transition-all"
              >
                <div>
                  <h3 className="text-sm md:text-base font-semibold text-slate-900">
                    {item.name}
                    {!item.is_active && (
                      <span className="ml-2 inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-200 text-slate-500 align-middle">
                        Inactive
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 font-normal mt-0.5">
                    {item.duration_minutes} min
                    {item.description ? ` · ${item.description}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base md:text-lg font-bold text-[#f80400]">
                    {item.currency} {item.price}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      openServiceModal(item, handleServiceSave, handleServiceDelete)
                    }
                    className="px-3 py-1 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-100 transition-colors shadow-2xs"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={() => openServiceModal(null, handleServiceSave, handleServiceDelete)}
          className="text-[#0149ff] hover:text-blue-700 font-semibold text-sm inline-flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add New Service
        </button>
      </section>

      {/* CARD 3: Weekly Availability */}
      <section className="bg-white rounded-2xl p-6 md:p-8 border border-slate-100 shadow-xs">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-lg md:text-xl font-bold text-slate-900">
              Weekly Availability
            </h2>
            <p className="text-xs text-slate-500 font-normal mt-0.5">
              {activeDaysCount} days · {timeBlocksCount} time blocks
            </p>
          </div>

          <button
            type="button"
            onClick={() => openScheduleModal(availability, handleScheduleSave)}
            className="bg-[#eef4ff] hover:bg-[#e2edff] text-[#0149ff] font-semibold text-xs md:text-sm px-4 py-2 rounded-xl transition-colors"
          >
            Edit Schedule
          </button>
        </div>

        <div className="space-y-4">
          {availability.map((dayItem) => (
            <div
              key={dayItem.day}
              className="flex flex-col sm:flex-row sm:items-center justify-between py-2 border-b border-slate-100 last:border-0 gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-[130px]">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    dayItem.active ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                />
                <span className="text-sm font-semibold text-slate-900">
                  {dayItem.day}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {dayItem.active ? (
                  dayItem.slots.map((slot, idx) => (
                    <div
                      key={idx}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-700 font-medium bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100"
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {slot.start} — {slot.end}
                      </span>
                    </div>
                  ))
                ) : (
                  <span className="text-xs text-slate-400 font-medium">
                    Unavailable
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CARD 4: Meeting Link */}
      <section className="bg-white rounded-2xl p-6 md:p-8 border border-slate-100 shadow-xs">
        <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-4">
          Meeting Link
        </h2>

        <form onSubmit={handleSaveMeetingLink} className="space-y-4">
          <div>
            <input
              type="url"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              placeholder="Enter your google meet link for appointments..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm md:text-base font-normal placeholder:text-slate-400 focus:border-[#0149ff] focus:ring-1 focus:ring-[#0149ff] focus:outline-none transition-all"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="bg-[#f80400] hover:bg-[#d80300] text-white px-7 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-xs active:scale-[0.99]"
            >
              Save Changes
            </button>
          </div>
        </form>
      </section>

      {/* CARD 5: Password */}
      <section className="bg-white rounded-2xl p-6 md:p-8 border border-slate-100 shadow-xs">
        <h2 className="text-lg md:text-xl font-bold text-slate-900">
          Password
        </h2>
        <p className="text-xs text-slate-500 font-normal mt-0.5 mb-5">
          Last changed 3 months ago
        </p>

        <div>
          <button
            type="button"
            onClick={openChangePasswordModal}
            className="bg-[#eef4ff] hover:bg-[#e2edff] text-[#0149ff] font-semibold text-xs md:text-sm px-5 py-2.5 rounded-xl transition-colors"
          >
            Change Password
          </button>
        </div>
      </section>

 </div>
 );
}
