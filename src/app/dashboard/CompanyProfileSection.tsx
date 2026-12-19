"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  Mail,
  Phone,
  Globe,
  MapPin,
  User,
  Calendar,
  Users,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Eye,
  EyeOff,
  X,
  Loader2,
  Hash,
  FileText,
  Award,
  GitBranch,
  AlertCircle,
  Pencil,
  Upload,
} from "lucide-react";
import toast from "react-hot-toast";

export interface DashboardCompanyProfileProps {
  company: {
    id: string;
    name: string;
    memberId: string;
    memberType: string | null;
    purchasedMembership: string | null;
    website: string | null;
    established: string | null;
    size: string | null;
    about: string | null;
    memberSince: string | null;
    memberFromYear: number | null;
    membershipExpiresAt: string | null;
    sector: string | null;
    taxNumber: string | null;
    logoUrl: string | null;
    isVerified: boolean;
    status: string;
    directors: string | null;
    designation: string | null;
    participationYears: string | null;
    scopeOfBusiness: string | null;
    servicesOffered: string | null;
    services: string[];
    location: {
      address: string | null;
      city: string | null;
      state: string | null;
      country: string | null;
      zipCode: string | null;
      phone: string | null;
      fax: string | null;
      email: string | null;
      contactPerson: string | null;
      contactPersonDesignation: string | null;
      mobile: string | null;
      skype: string | null;
      wechat: string | null;
    } | null;
  };
  user: {
    name: string | null;
    email: string;
    phone: string | null;
  };
  branch: {
    name: string;
    address: string | null;
    city: string | null;
    country: string | null;
    contactPerson: string | null;
    phone: string | null;
    email: string | null;
  } | null;
}

function normalizeUrl(url?: string | null) {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^javascript:/i.test(trimmed) || /^data:/i.test(trimmed)) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

interface EditFormState {
  name: string;
  website: string;
  established: string;
  size: string;
  sector: string;
  taxNumber: string;
  logoUrl: string;
  about: string;
  designation: string;
  directors: string;
  scopeOfBusiness: string;
  servicesOffered: string;
  participationYears: string;
  contactPerson: string;
  contactPersonDesignation: string;
  email: string;
  phone: string;
  mobile: string;
  address: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  skype: string;
  wechat: string;
}

function companyToEditForm(
  c: DashboardCompanyProfileProps["company"]
): EditFormState {
  return {
    name: c.name || "",
    website: c.website || "",
    established: formatYear(c.established) || "",
    size: c.size || "",
    sector: c.sector || "",
    taxNumber: c.taxNumber || "",
    logoUrl: c.logoUrl || "",
    about: c.about || "",
    designation: c.designation || "",
    directors: c.directors || "",
    scopeOfBusiness: c.scopeOfBusiness || "",
    servicesOffered: c.servicesOffered || "",
    participationYears: c.participationYears || "",
    contactPerson: c.location?.contactPerson || "",
    contactPersonDesignation: c.location?.contactPersonDesignation || "",
    email: c.location?.email || "",
    phone: c.location?.phone || "",
    mobile: c.location?.mobile || "",
    address: c.location?.address || "",
    city: c.location?.city || "",
    state: c.location?.state || "",
    country: c.location?.country || "",
    zipCode: c.location?.zipCode || "",
    skype: c.location?.skype || "",
    wechat: c.location?.wechat || "",
  };
}

function formatYear(dateStr?: string | null) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? null : d.getFullYear().toString();
}

function formatDate(dateStr?: string | null) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function DetailItem({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: React.ElementType;
  label: string;
  value?: string | null;
  href?: string;
}) {
  const display = value?.trim();
  return (
    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-gray-50/70 border border-gray-100">
      <div className="p-2 rounded-lg bg-white border border-gray-100 text-[#004aad] shrink-0">
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          {label}
        </p>
        {display ? (
          href ? (
            <a
              href={href}
              target={href.startsWith("http") ? "_blank" : undefined}
              rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
              className="text-sm font-medium text-[#004aad] hover:underline break-all inline-flex items-center gap-1 mt-0.5"
            >
              <span>{display}</span>
              {href.startsWith("http") && <ExternalLink className="w-3 h-3 shrink-0" />}
            </a>
          ) : (
            <p className="text-sm font-medium text-gray-900 break-words mt-0.5">
              {display}
            </p>
          )
        ) : (
          <p className="text-sm text-gray-400 italic mt-0.5">Not provided</p>
        )}
      </div>
    </div>
  );
}

export default function CompanyProfileSection({
  company: initialCompany,
  user,
  branch,
}: DashboardCompanyProfileProps) {
  const router = useRouter();
  const [company, setCompany] = useState(initialCompany);

  useEffect(() => {
    setCompany(initialCompany);
  }, [initialCompany]);

  // Edit profile state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<EditFormState>(() =>
    companyToEditForm(initialCompany)
  );
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Change password state
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isPasswordModalOpen && !isEditModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isPasswordModalOpen && !submitting) setIsPasswordModalOpen(false);
        if (isEditModalOpen && !editSubmitting) setIsEditModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPasswordModalOpen, isEditModalOpen, submitting, editSubmitting]);

  useEffect(() => {
    return () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);

  const openEditModal = () => {
    setEditError(null);
    setLogoFile(null);
    if (logoPreview) {
      URL.revokeObjectURL(logoPreview);
      setLogoPreview(null);
    }
    setEditForm(companyToEditForm(company));
    setIsEditModalOpen(true);
  };

  const handleEditFieldChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const uploadLogoToS3 = async (fileToUpload: File): Promise<string> => {
    const params = new URLSearchParams({
      filename: fileToUpload.name,
      contentType: fileToUpload.type || "application/octet-stream",
      folder: "admin",
    });
    const presignResp = await fetch(`/api/upload-url?${params.toString()}`);
    if (!presignResp.ok) {
      throw new Error(`Failed to prepare logo upload (${presignResp.status})`);
    }
    const data = await presignResp.json();
    if (data.post) {
      const fd = new FormData();
      Object.entries(data.post.fields).forEach(([k, v]) =>
        fd.append(k, v as string)
      );
      fd.append("file", fileToUpload);
      const upResp = await fetch(data.post.url, { method: "POST", body: fd });
      if (!upResp.ok) throw new Error("Failed to upload logo image.");
      return data.publicUrl;
    } else if (data.uploadUrl) {
      const upResp = await fetch(data.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": fileToUpload.type || "application/octet-stream" },
        body: fileToUpload,
      });
      if (!upResp.ok) throw new Error("Failed to upload logo image.");
      return data.publicUrl;
    }
    throw new Error("Invalid upload response.");
  };

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEditError(null);

    if (!editForm.name.trim()) {
      setEditError("Company name is required.");
      return;
    }

    if (
      editForm.established.trim() &&
      !/^\d{4}$/.test(editForm.established.trim())
    ) {
      setEditError("Established year must be a 4-digit year (e.g., 2012).");
      return;
    }

    setEditSubmitting(true);
    try {
      let finalLogoUrl = editForm.logoUrl.trim();
      if (logoFile) {
        finalLogoUrl = await uploadLogoToS3(logoFile);
      }

      const res = await fetch("/api/company/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name.trim(),
          website: editForm.website,
          established: editForm.established.trim() || null,
          size: editForm.size,
          sector: editForm.sector,
          taxNumber: editForm.taxNumber,
          logoUrl: finalLogoUrl || null,
          about: editForm.about,
          designation: editForm.designation,
          directors: editForm.directors,
          scopeOfBusiness: editForm.scopeOfBusiness,
          servicesOffered: editForm.servicesOffered,
          participationYears: editForm.participationYears,
          location: {
            contactPerson: editForm.contactPerson,
            contactPersonDesignation: editForm.contactPersonDesignation,
            email: editForm.email,
            phone: editForm.phone,
            mobile: editForm.mobile,
            address: editForm.address,
            city: editForm.city,
            state: editForm.state,
            country: editForm.country,
            zipCode: editForm.zipCode,
            skype: editForm.skype,
            wechat: editForm.wechat,
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEditError(data.error || "Failed to update company profile.");
        return;
      }

      if (data.company) {
        setCompany(data.company);
      }
      toast.success(data.message || "Company profile updated successfully.");
      setIsEditModalOpen(false);
      setLogoFile(null);
      if (logoPreview) {
        URL.revokeObjectURL(logoPreview);
        setLogoPreview(null);
      }
      router.refresh();
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Network error. Please try again."
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  const openPasswordModal = () => {
    setFormError(null);
    setFormSuccess(null);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
    setIsPasswordModalOpen(true);
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setFormError("Please fill in all password fields.");
      return;
    }
    if (newPassword.length < 6) {
      setFormError("New password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError("New password and confirm password do not match.");
      return;
    }
    if (currentPassword === newPassword) {
      setFormError("New password must be different from your current password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/company/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || "Failed to change password.");
        return;
      }

      const msg = data.message || "Password changed successfully.";
      setFormSuccess(msg);
      toast.success(msg);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        setIsPasswordModalOpen(false);
        setFormSuccess(null);
      }, 1200);
    } catch {
      setFormError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const loc = company.location;
  const fullAddress = [
    loc?.address,
    loc?.city,
    loc?.state,
    loc?.country,
    loc?.zipCode,
  ]
    .filter((v) => v && v.trim())
    .join(", ");

  const contactPerson = loc?.contactPerson || user.name || null;
  const designation =
    company.designation || loc?.contactPersonDesignation || null;
  const phoneDisplay = [loc?.phone, loc?.mobile]
    .filter((v, i, arr) => v && v.trim() && arr.indexOf(v) === i)
    .join(" / ") || user.phone;
  const memberSinceDisplay = company.memberFromYear
    ? String(company.memberFromYear)
    : formatYear(company.memberSince);
  const establishedDisplay = formatYear(company.established);
  const expiryDisplay = formatDate(company.membershipExpiresAt);
  const websiteHref = normalizeUrl(company.website);

  const statusColor =
    company.status === "LIVE"
      ? "bg-green-50 text-green-700 border-green-200"
      : company.status === "SUSPENDED"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-red-50 text-red-700 border-red-200";

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-gray-200/80 overflow-hidden mb-12">
      {/* Header */}
      <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-[#004aad]/[0.03] to-transparent flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-gray-200 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-sm p-1.5">
            {company.logoUrl ? (
              <img
                src={company.logoUrl}
                alt={`${company.name} logo`}
                className="w-full h-full object-contain"
              />
            ) : (
              <Building2 className="w-8 h-8 text-gray-300" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 break-words">
                {company.name}
              </h2>
              {company.isVerified && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#004aad] border border-blue-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColor}`}
              >
                {company.status}
              </span>
              {branch && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  <GitBranch className="w-3 h-3" />
                  Branch Account
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-sm text-gray-500">
              {company.memberId && (
                <span className="inline-flex items-center gap-1 font-medium text-gray-700">
                  <Hash className="w-3.5 h-3.5 text-gray-400" />
                  Member ID: {company.memberId}
                </span>
              )}
              {company.sector && (
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-gray-400" />
                  {company.sector}
                </span>
              )}
              {expiryDisplay && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-gray-400" />
                  Valid until {expiryDisplay}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href={`/company/details/${company.id}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            View Public Profile
          </Link>
          {!branch && (
            <button
              type="button"
              onClick={openEditModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-[#004aad] bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              Edit Profile
            </button>
          )}
          <button
            type="button"
            onClick={openPasswordModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#004aad] hover:bg-[#003a8c] transition-colors shadow-sm cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            Change Password
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 space-y-6">
        {/* Core Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <DetailItem
            icon={Mail}
            label="Account Email"
            value={user.email}
            href={`mailto:${user.email}`}
          />
          <DetailItem
            icon={User}
            label="Contact Person"
            value={
              contactPerson && designation
                ? `${contactPerson} (${designation})`
                : contactPerson || designation
            }
          />
          <DetailItem
            icon={Phone}
            label="Phone / Mobile"
            value={phoneDisplay}
          />
          <DetailItem
            icon={Mail}
            label="Company Email"
            value={loc?.email || user.email}
            href={
              loc?.email || user.email
                ? `mailto:${loc?.email || user.email}`
                : undefined
            }
          />
          <DetailItem
            icon={Globe}
            label="Website"
            value={company.website}
            href={websiteHref || undefined}
          />
          <DetailItem
            icon={MapPin}
            label="Address"
            value={fullAddress}
          />
          <DetailItem
            icon={Calendar}
            label="Established"
            value={establishedDisplay}
          />
          <DetailItem
            icon={Award}
            label="Member Since"
            value={memberSinceDisplay}
          />
          <DetailItem
            icon={Users}
            label="Company Size"
            value={company.size}
          />
          {company.taxNumber && (
            <DetailItem
              icon={FileText}
              label="Tax / Registration No."
              value={company.taxNumber}
            />
          )}
          {loc?.skype && (
            <DetailItem icon={User} label="Skype / Teams" value={loc.skype} />
          )}
          {loc?.wechat && (
            <DetailItem icon={User} label="WeChat" value={loc.wechat} />
          )}
        </div>

        {/* Branch details when signed in via a branch account */}
        {branch && (
          <div className="rounded-xl bg-indigo-50/50 border border-indigo-100 p-4">
            <h3 className="text-sm font-semibold text-indigo-900 flex items-center gap-2 mb-3">
              <GitBranch className="w-4 h-4" />
              Active Branch Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
              <div>
                <p className="text-xs font-medium text-indigo-500 uppercase">Branch Name</p>
                <p className="font-medium text-gray-900">{branch.name}</p>
              </div>
              {branch.contactPerson && (
                <div>
                  <p className="text-xs font-medium text-indigo-500 uppercase">Contact Person</p>
                  <p className="font-medium text-gray-900">{branch.contactPerson}</p>
                </div>
              )}
              {branch.phone && (
                <div>
                  <p className="text-xs font-medium text-indigo-500 uppercase">Phone</p>
                  <p className="font-medium text-gray-900">{branch.phone}</p>
                </div>
              )}
              {(branch.address || branch.city || branch.country) && (
                <div>
                  <p className="text-xs font-medium text-indigo-500 uppercase">Location</p>
                  <p className="font-medium text-gray-900">
                    {[branch.address, branch.city, branch.country]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* About & Additional Details */}
        {(company.about ||
          company.services.length > 0 ||
          company.servicesOffered ||
          company.scopeOfBusiness ||
          company.directors ||
          company.participationYears) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
            {company.about && (
              <div className="p-4 rounded-xl bg-gray-50/70 border border-gray-100 lg:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  About Company
                </p>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                  {company.about}
                </p>
              </div>
            )}

            {(company.services.length > 0 || company.servicesOffered) && (
              <div className="p-4 rounded-xl bg-gray-50/70 border border-gray-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                  Services
                </p>
                {company.services.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {company.services.map((svc) => (
                      <span
                        key={svc}
                        className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-[#004aad] border border-blue-100"
                      >
                        {svc}
                      </span>
                    ))}
                  </div>
                )}
                {company.servicesOffered && (
                  <p className="text-sm text-gray-700 whitespace-pre-line">
                    {company.servicesOffered}
                  </p>
                )}
              </div>
            )}

            {company.scopeOfBusiness && (
              <div className="p-4 rounded-xl bg-gray-50/70 border border-gray-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Scope of Business
                </p>
                <p className="text-sm text-gray-700 whitespace-pre-line">
                  {company.scopeOfBusiness}
                </p>
              </div>
            )}

            {company.directors && (
              <div className="p-4 rounded-xl bg-gray-50/70 border border-gray-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Directors / Management
                </p>
                <p className="text-sm text-gray-700 whitespace-pre-line">
                  {company.directors}
                </p>
              </div>
            )}

            {company.participationYears && (
              <div className="p-4 rounded-xl bg-gray-50/70 border border-gray-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                  Conference Participation Years
                </p>
                <p className="text-sm text-gray-700">
                  {company.participationYears}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Company Profile Modal */}
      {isEditModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => {
            if (!editSubmitting) setIsEditModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-blue-50 text-[#004aad]">
                  <Pencil className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    Edit Company Profile
                  </h3>
                  <p className="text-xs text-gray-500">
                    Update your company information and contact details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!editSubmitting) setIsEditModalOpen(false);
                }}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleEditSubmit}
              className="flex flex-col flex-1 min-h-0"
            >
              <div className="p-6 space-y-6 overflow-y-auto flex-1">
                {editError && (
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{editError}</span>
                  </div>
                )}

                {/* Logo Upload */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-gray-50/70 border border-gray-100">
                  <div className="w-20 h-20 rounded-xl border border-gray-200 bg-white flex items-center justify-center overflow-hidden shrink-0 p-1.5">
                    {logoPreview || editForm.logoUrl ? (
                      <img
                        src={logoPreview || editForm.logoUrl}
                        alt="Company logo preview"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Building2 className="w-8 h-8 text-gray-300" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-gray-800">
                      Company Logo
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#004aad] bg-white border border-blue-200 hover:bg-blue-50 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        {logoPreview || editForm.logoUrl ? "Change Logo" : "Upload Logo"}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoFileChange}
                          className="hidden"
                        />
                      </label>
                      {(logoPreview || editForm.logoUrl) && (
                        <button
                          type="button"
                          onClick={() => {
                            if (logoPreview) {
                              URL.revokeObjectURL(logoPreview);
                              setLogoPreview(null);
                            }
                            setLogoFile(null);
                            setEditForm((prev) => ({ ...prev, logoUrl: "" }));
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 cursor-pointer transition-colors"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Basic Company Info */}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                    Basic Information
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Company Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        name="name"
                        value={editForm.name}
                        onChange={handleEditFieldChange}
                        required
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Website
                      </label>
                      <input
                        name="website"
                        value={editForm.website}
                        onChange={handleEditFieldChange}
                        placeholder="https://example.com"
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Established Year
                      </label>
                      <input
                        name="established"
                        value={editForm.established}
                        onChange={handleEditFieldChange}
                        placeholder="e.g., 2012"
                        maxLength={4}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Company Size
                      </label>
                      <input
                        name="size"
                        value={editForm.size}
                        onChange={handleEditFieldChange}
                        placeholder="e.g., 50-100 employees"
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Sector
                      </label>
                      <input
                        name="sector"
                        value={editForm.sector}
                        onChange={handleEditFieldChange}
                        placeholder="e.g., Freight Forwarding"
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tax / Registration No.
                      </label>
                      <input
                        name="taxNumber"
                        value={editForm.taxNumber}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                  </div>
                </div>

                {/* Contact & Location */}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                    Contact & Location
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Contact Person
                      </label>
                      <input
                        name="contactPerson"
                        value={editForm.contactPerson}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Designation
                      </label>
                      <input
                        name="designation"
                        value={editForm.designation}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Company Email
                      </label>
                      <input
                        name="email"
                        type="email"
                        value={editForm.email}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone
                      </label>
                      <input
                        name="phone"
                        value={editForm.phone}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Mobile
                      </label>
                      <input
                        name="mobile"
                        value={editForm.mobile}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Address
                      </label>
                      <input
                        name="address"
                        value={editForm.address}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        City
                      </label>
                      <input
                        name="city"
                        value={editForm.city}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        State / Province
                      </label>
                      <input
                        name="state"
                        value={editForm.state}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Country
                      </label>
                      <input
                        name="country"
                        value={editForm.country}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Zip / Postal Code
                      </label>
                      <input
                        name="zipCode"
                        value={editForm.zipCode}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Skype / Teams
                      </label>
                      <input
                        name="skype"
                        value={editForm.skype}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        WeChat
                      </label>
                      <input
                        name="wechat"
                        value={editForm.wechat}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                  </div>
                </div>

                {/* About & Business */}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                    About & Business
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        About Company
                      </label>
                      <textarea
                        name="about"
                        rows={3}
                        value={editForm.about}
                        onChange={handleEditFieldChange}
                        className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Services Offered
                        </label>
                        <textarea
                          name="servicesOffered"
                          rows={2}
                          value={editForm.servicesOffered}
                          onChange={handleEditFieldChange}
                          className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Scope of Business
                        </label>
                        <textarea
                          name="scopeOfBusiness"
                          rows={2}
                          value={editForm.scopeOfBusiness}
                          onChange={handleEditFieldChange}
                          className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Directors / Management
                        </label>
                        <input
                          name="directors"
                          value={editForm.directors}
                          onChange={handleEditFieldChange}
                          className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Conference Participation Years
                        </label>
                        <input
                          name="participationYears"
                          value={editForm.participationYears}
                          onChange={handleEditFieldChange}
                          placeholder="e.g., 2022, 2023, 2024"
                          className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-gray-100 bg-gray-50/50 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  disabled={editSubmitting}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold text-white bg-[#004aad] hover:bg-[#003a8c] disabled:opacity-60 cursor-pointer"
                >
                  {editSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {isPasswordModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => {
            if (!submitting) setIsPasswordModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-blue-50 text-[#004aad]">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    Change Password
                  </h3>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!submitting) setIsPasswordModalOpen(false);
                }}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="currentPassword"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Current Password
                </label>
                <div className="relative">
                  <input
                    id="currentPassword"
                    type={showCurrent ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    tabIndex={-1}
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="newPassword"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="newPassword"
                    type={showNew ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    tabIndex={-1}
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#004aad]/30 focus:border-[#004aad]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    tabIndex={-1}
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#004aad] hover:bg-[#003a8c] disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
