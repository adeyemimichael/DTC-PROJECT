"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import toast from "react-hot-toast";
import {
  Clock,
  Plus,
  Upload,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  useProfile,
  usePassportUpload,
  useServices,
  useDoctorAvailability,
  type Service,
  type DayAvailability,
} from "@/hooks";
import { getSignedUrl } from "@/lib/utils/storage";
import { useDoctorSettingsModals } from "@/context/DoctorSettingsModalsContext";
import type { ServiceInput } from "@/hooks/useServices";

export default function DoctorSettingsPage() {
  const {
    profile,
    isLoading: isLoadingProfile,
    updateProfile,
    fetchProfile,
  } = useProfile("clinician");
  const { uploadPassport, isUploading: isUploadingPassport } =
    usePassportUpload();

  const [isSavingAccount, setIsSavingAccount] = useState(false);
  const [isSavingMeetingLink, setIsSavingMeetingLink] = useState(false);
  const [passportSignedUrl, setPassportSignedUrl] = useState<string | null>(
    null,
  );

  // 1. Account Information State — populated from /api/clinicians/me
  const [accountInfo, setAccountInfo] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    specialty: "",
    license: "",
    experience: "",
    qualifications: "",
  });

  // 4. Meeting Link State — populated from /api/clinicians/me
  const [meetingLink, setMeetingLink] = useState("");

  useEffect(() => {
    if (profile) {
      const nameParts = (profile.full_name || "").trim().split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";

      setAccountInfo((prev) => ({
        ...prev,
        firstName: firstName || prev.firstName,
        lastName: lastName || prev.lastName,
        email: profile.email || prev.email,
        phone: profile.phone || prev.phone,
        specialty: profile.specialty || prev.specialty,
        license: profile.license_number || prev.license,
        experience: profile.experience_years || prev.experience,
        qualifications: profile.qualifications || prev.qualifications,
      }));

      if (profile.default_meeting_link) {
        setMeetingLink(profile.default_meeting_link);
      }
    }
  }, [profile]);

  // Generate signed URL for private passports bucket
  useEffect(() => {
    if (profile?.passport_url) {
      getSignedUrl("passports", profile.passport_url).then(
        setPassportSignedUrl,
      );
    } else {
      setPassportSignedUrl(null);
    }
  }, [profile?.passport_url]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePassportChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const result = await uploadPassport(file);

    if (result.success && result.path) {
      const updateResult = await updateProfile({
        passport_url: result.path,
      });

      if (updateResult.success) {
        if (result.signedUrl) {
          setPassportSignedUrl(result.signedUrl);
        }
        await fetchProfile();
      } else {
        toast.error("Passport uploaded but failed to update profile");
      }
    }
  };

  const handleSaveAccountInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAccount(true);

    const fullName = `${accountInfo.firstName} ${accountInfo.lastName}`.trim();
    const res = await updateProfile({
      full_name: fullName,
      email: accountInfo.email.trim(),
      phone: accountInfo.phone.trim(),
      specialty: accountInfo.specialty.trim(),
      license_number: accountInfo.license.trim(),
      experience_years: accountInfo.experience.trim(),
      qualifications: accountInfo.qualifications.trim(),
    });

    setIsSavingAccount(false);

    if (res.success) {
      toast.success("Account information updated successfully!");
    } else {
      toast.error(res.error || "Failed to update account information");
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

  const handleSaveMeetingLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingMeetingLink(true);

    const res = await updateProfile({
      default_meeting_link: meetingLink.trim(),
    });

    setIsSavingMeetingLink(false);

    if (res.success) {
      toast.success("Meeting link saved successfully!");
    } else {
      toast.error(res.error || "Failed to save meeting link");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Hidden File Input for Passport */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handlePassportChange}
        accept="image/jpeg,image/png"
        className="hidden"
      />

      {/* CARD 1: Account Information */}
      <section className="bg-white rounded-2xl p-6 md:p-8 border border-slate-100 shadow-xs relative">
        {isLoadingProfile && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-[1px] rounded-2xl flex items-center justify-center z-10">
            <div className="flex items-center gap-2 text-slate-500 font-medium text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-[#0149ff]" />
              Loading profile details...
            </div>
          </div>
        )}

        <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-6">
          Account Information
        </h2>

        <form onSubmit={handleSaveAccountInfo} className="space-y-6">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start">
            {/* Passport Photo Column */}
            <div className="flex flex-col items-center shrink-0 mx-auto md:mx-0">
              <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-slate-200 shadow-sm bg-slate-100 flex items-center justify-center">
                {isUploadingPassport ? (
                  <div className="flex flex-col items-center gap-1 text-slate-500 text-xs">
                    <Loader2 className="w-6 h-6 animate-spin text-[#0149ff]" />
                    Uploading...
                  </div>
                ) : passportSignedUrl ? (
                  <Image
                    src={passportSignedUrl}
                    alt="Passport Photo"
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-slate-400 p-2 text-center">
                    <Upload className="w-6 h-6" />
                    <span className="text-[10px] font-medium leading-tight">
                      No Passport
                    </span>
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={isUploadingPassport}
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 text-xs md:text-sm font-semibold text-[#0149ff] hover:text-blue-700 hover:underline transition-colors focus:outline-none disabled:opacity-50"
              >
                {passportSignedUrl ? "Change Photo" : "Upload Photo"}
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
              disabled={isSavingAccount || isLoadingProfile}
              className="bg-[#f80400] hover:bg-[#d80300] disabled:opacity-50 text-white px-7 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-xs active:scale-[0.99] inline-flex items-center gap-2"
            >
              {isSavingAccount && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSavingAccount ? "Saving..." : "Save Changes"}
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
              disabled={isSavingMeetingLink || isLoadingProfile}
              className="bg-[#f80400] hover:bg-[#d80300] disabled:opacity-50 text-white px-7 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-xs active:scale-[0.99] inline-flex items-center gap-2"
            >
              {isSavingMeetingLink && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {isSavingMeetingLink ? "Saving..." : "Save Changes"}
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
