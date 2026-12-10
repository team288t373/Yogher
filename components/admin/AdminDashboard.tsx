"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Lock,
  Eye,
  EyeOff,
  LogOut,
  RefreshCw,
  Download,
  Search,
  Phone,
  MessageCircle,
  Copy,
  Check,
  Trash2,
  Plus,
  KeyRound,
  FileText,
  X,
  Users,
  Sparkles,
  Calendar,
  Clock,
  ArrowLeft,
  AlertCircle,
} from "lucide-react";
import {
  supabase,
  saveLeadToBackend,
  type LeadRecord,
  type LeadSourcePage,
  type LeadStatus,
} from "@/lib/supabase";

const STATUS_META: Record<
  LeadStatus,
  { label: string; badgeClass: string; selectClass: string }
> = {
  new: {
    label: "New",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
    selectClass: "bg-amber-50 text-amber-900 border-amber-300",
  },
  contacted: {
    label: "Contacted",
    badgeClass: "bg-sky-100 text-sky-900 border-sky-200",
    selectClass: "bg-sky-50 text-sky-900 border-sky-300",
  },
  converted: {
    label: "Joined",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-200",
    selectClass: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  not_interested: {
    label: "Not Interested",
    badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
    selectClass: "bg-stone-50 text-stone-700 border-stone-300",
  },
};

function formatDateIST(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

function getISTDateKey(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(isoString));
  } catch {
    return isoString.slice(0, 10);
  }
}

function normalizeAdminId(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return "";
  const atIndex = trimmed.indexOf("@");
  if (atIndex === -1) {
    return `${trimmed}@yogher.in`;
  }
  const domainPart = trimmed.slice(atIndex + 1);
  if (!domainPart) {
    return `${trimmed}yogher.in`;
  }
  return domainPart.includes(".")
    ? trimmed
    : `${trimmed.slice(0, atIndex)}@yogher.in`;
}

function buildWhatsAppFollowUpUrl(lead: LeadRecord): string {
  const digits = lead.phone.replace(/\D/g, "");
  const cleanDigits = digits.length === 10 ? `91${digits}` : digits;
  const brandName = lead.source_page === "glowher" ? "GlowHer Face Yoga" : "YogHer";
  const detail =
    lead.source_page === "glowher"
      ? lead.preferred_time || "face yoga classes"
      : lead.goal || "live yoga classes";
  const msg = `Hi ${lead.name}! Thank you for reaching out to ${brandName} regarding ${detail}. Here are our live batch timings & joining details:`;
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(msg)}`;
}

function escapeCsvCell(value: string | null | undefined): string {
  const str = (value ?? "").toString().replace(/\r?\n/g, " ");
  if (str.includes(",") || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function AdminDashboard() {
  // Auth state
  const [authChecking, setAuthChecking] = useState(true);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Leads & filters state
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [sourceFilter, setSourceFilter] = useState<"all" | LeadSourcePage>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | LeadStatus>("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "7d" | "30d">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Per-row interactive states
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modals
  const [notesTarget, setNotesTarget] = useState<LeadRecord | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<LeadRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newLeadSource, setNewLeadSource] = useState<LeadSourcePage>("yogher");
  const [newLeadName, setNewLeadName] = useState("");
  const [newLeadPhone, setNewLeadPhone] = useState("");
  const [newLeadDetail, setNewLeadDetail] = useState("");
  const [addingLead, setAddingLead] = useState(false);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordModalErr, setPasswordModalErr] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  }, []);

  const fetchLeads = useCallback(async () => {
    setLoadingLeads(true);
    setBannerError(null);
    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(2000);

    if (error) {
      setBannerError(error.message || "Could not load leads from backend.");
    } else {
      setLeads((data as LeadRecord[]) || []);
    }
    setLoadingLeads(false);
  }, []);

  // Verify existing session on load
  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (mounted) {
        if (user && user.app_metadata?.role === "admin") {
          setAdminEmail(user.email || "admin");
          await fetchLeads();
        } else {
          if (user) {
            await supabase.auth.signOut();
          }
          setAdminEmail(null);
        }
        setAuthChecking(false);
      }
    };

    checkSession();

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const user = session?.user;
      if (user && user.app_metadata?.role === "admin") {
        setAdminEmail(user.email || "admin");
      } else {
        setAdminEmail(null);
        setLeads([]);
      }
    });

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, [fetchLeads]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const normalizedEmail = normalizeAdminId(loginId);
    if (!normalizedEmail || !loginPassword) {
      setLoginError("Please enter both Admin ID and Password.");
      return;
    }

    setLoginLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: loginPassword,
    });

    if (error || !data.user) {
      setLoginError("Invalid Admin ID or Password. Please try again.");
      setLoginLoading(false);
      return;
    }

    if (data.user.app_metadata?.role !== "admin") {
      await supabase.auth.signOut();
      setLoginError("This account does not have Admin access.");
      setLoginLoading(false);
      return;
    }

    setAdminEmail(data.user.email || normalizedEmail);
    setLoginPassword("");
    setLoginLoading(false);
    await fetchLeads();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setAdminEmail(null);
    setLeads([]);
  };

  const handleStatusChange = async (lead: LeadRecord, nextStatus: LeadStatus) => {
    setUpdatingId(lead.id);
    const prev = lead.status;
    setLeads((curr) =>
      curr.map((item) => (item.id === lead.id ? { ...item, status: nextStatus } : item))
    );

    const { error } = await supabase
      .from("leads")
      .update({ status: nextStatus })
      .eq("id", lead.id);

    if (error) {
      setLeads((curr) =>
        curr.map((item) => (item.id === lead.id ? { ...item, status: prev } : item))
      );
      setBannerError("Failed to update status: " + error.message);
    } else {
      showToast(`Status updated to ${STATUS_META[nextStatus].label}`);
    }
    setUpdatingId(null);
  };

  const handleSaveNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notesTarget) return;
    setSavingNotes(true);

    const trimmed = notesDraft.trim() || null;
    const { error } = await supabase
      .from("leads")
      .update({ notes: trimmed })
      .eq("id", notesTarget.id);

    if (error) {
      setBannerError("Could not save note: " + error.message);
    } else {
      setLeads((curr) =>
        curr.map((item) =>
          item.id === notesTarget.id ? { ...item, notes: trimmed } : item
        )
      );
      setNotesTarget(null);
      showToast("Notes saved");
    }
    setSavingNotes(false);
  };

  const handleDeleteLead = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    const { error } = await supabase
      .from("leads")
      .delete()
      .eq("id", deleteTarget.id);

    if (error) {
      setBannerError("Could not delete lead: " + error.message);
    } else {
      setLeads((curr) => curr.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast("Lead removed");
    }
    setDeleting(false);
  };

  const handleAddManualLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName.trim() || newLeadPhone.trim().length < 7) {
      setBannerError("Please enter valid name and phone number.");
      return;
    }

    setAddingLead(true);
    const saved = await saveLeadToBackend({
      source_page: newLeadSource,
      form_type: "manual",
      name: newLeadName.trim(),
      phone: newLeadPhone.trim(),
      goal: newLeadSource === "yogher" ? newLeadDetail.trim() || null : null,
      preferred_time: newLeadSource === "glowher" ? newLeadDetail.trim() || null : null,
    });

    if (saved) {
      setShowAddModal(false);
      setNewLeadName("");
      setNewLeadPhone("");
      setNewLeadDetail("");
      await fetchLeads();
      showToast("Lead added to shared backend");
    } else {
      setBannerError("Failed to add lead. Please try again.");
    }
    setAddingLead(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordModalErr(null);

    if (newPassword.length < 8) {
      setPasswordModalErr("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordModalErr("Passwords do not match.");
      return;
    }

    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setPasswordModalErr(error.message);
    } else {
      setShowPasswordModal(false);
      setNewPassword("");
      setConfirmPassword("");
      showToast("Admin password updated successfully");
    }
    setChangingPassword(false);
  };

  const handleCopyPhone = (id: string, phone: string) => {
    navigator.clipboard?.writeText(phone);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const todayIST = useMemo(() => getISTDateKey(new Date().toISOString()), []);

  const stats = useMemo(() => {
    const total = leads.length;
    const yogher = leads.filter((l) => l.source_page === "yogher").length;
    const glowher = leads.filter((l) => l.source_page === "glowher").length;
    const today = leads.filter((l) => getISTDateKey(l.created_at) === todayIST).length;
    const pending = leads.filter((l) => l.status === "new").length;
    return { total, yogher, glowher, today, pending };
  }, [leads, todayIST]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();

    return leads.filter((lead) => {
      if (sourceFilter !== "all" && lead.source_page !== sourceFilter) return false;
      if (statusFilter !== "all" && lead.status !== statusFilter) return false;

      if (dateFilter === "today") {
        if (getISTDateKey(lead.created_at) !== todayIST) return false;
      } else if (dateFilter === "7d") {
        if (nowMs - new Date(lead.created_at).getTime() > 7 * 86400000) return false;
      } else if (dateFilter === "30d") {
        if (nowMs - new Date(lead.created_at).getTime() > 30 * 86400000) return false;
      }

      if (q) {
        const hay = [
          lead.name,
          lead.phone,
          lead.goal,
          lead.preferred_time,
          lead.notes,
          lead.utm_source,
          lead.utm_campaign,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [leads, sourceFilter, statusFilter, dateFilter, searchQuery, todayIST]);

  const handleExportCsv = () => {
    const headers = [
      "Date (IST)",
      "Page",
      "Form Type",
      "Name",
      "Phone",
      "Goal",
      "Preferred Time",
      "Status",
      "Notes",
      "UTM Source",
      "UTM Medium",
      "UTM Campaign",
      "UTM Content",
    ];
    const rows = filteredLeads.map((l) => [
      formatDateIST(l.created_at),
      l.source_page.toUpperCase(),
      l.form_type,
      l.name,
      l.phone,
      l.goal || "",
      l.preferred_time || "",
      STATUS_META[l.status]?.label || l.status,
      l.notes || "",
      l.utm_source || "",
      l.utm_medium || "",
      l.utm_campaign || "",
      l.utm_content || "",
    ]);

    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map(escapeCsvCell).join(","))
        .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `yogher-glowher-leads-${todayIST}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredLeads.length} leads to CSV`);
  };

  // Initial loading spinner
  if (authChecking) {
    return (
      <div className="min-h-screen bg-softpink flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-bordeaux">
          <RefreshCw className="w-7 h-7 animate-spin" />
          <p className="text-sm font-semibold">Connecting to YogHer & GlowHer Backend...</p>
        </div>
      </div>
    );
  }

  // Login Gate
  if (!adminEmail) {
    return (
      <div className="min-h-screen bg-softpink flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-[440px]">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted hover:text-bordeaux mb-4 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </Link>

          <div className="bg-white rounded-card-lg border border-cotton shadow-xl shadow-bordeaux/5 p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2 mb-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cotton text-bordeaux text-xs font-bold uppercase tracking-eyebrow">
                <Lock className="w-3.5 h-3.5" />
                <span>Protected CRM</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold">
                <span className="px-2 py-0.5 rounded-full bg-bordeaux text-white">YogHer</span>
                <span className="px-2 py-0.5 rounded-full bg-pink/30 text-bordeaux">GlowHer</span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-[26px] font-extrabold text-bordeaux tracking-tight leading-tight">
              Leads Admin Login
            </h1>
            <p className="text-sm text-muted mt-1.5 mb-6">
              Sign in with your Admin ID & Password to view and manage leads from both YogHer and GlowHer.
            </p>

            {loginError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-id"
                  className="block text-xs font-semibold text-bordeaux uppercase tracking-wider mb-1.5"
                >
                  Admin ID
                </label>
                <input
                  id="admin-id"
                  type="text"
                  autoComplete="username"
                  required
                  placeholder="Yogheryoga@"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  disabled={loginLoading}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-input-border bg-white text-bordeaux placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-bordeaux"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-bordeaux uppercase tracking-wider mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    placeholder="Enter password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    disabled={loginLoading}
                    className="w-full min-h-[46px] pl-3.5 pr-11 py-2.5 rounded-xl border border-input-border bg-white text-bordeaux placeholder:text-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-bordeaux"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-muted hover:text-bordeaux rounded-lg"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full min-h-[48px] px-6 py-3 rounded-full bg-bordeaux text-white font-bold text-sm tracking-wide shadow-md hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-bordeaux transition-all disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {loginLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In to Admin Panel</span>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Dashboard
  return (
    <div className="min-h-screen bg-softpink text-bordeaux pb-12">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-bordeaux text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-2xl shadow-xl border border-white/15 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-300" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-cotton">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              title="Back to website"
              className="w-9 h-9 rounded-full bg-softpink border border-cotton flex items-center justify-center text-bordeaux hover:bg-cotton transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-bordeaux">
                  YogHer × GlowHer Leads CRM
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Shared Live Backend
                </span>
              </div>
              <p className="text-[11px] text-muted">Signed in as {adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={fetchLeads}
              disabled={loadingLeads}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-softpink hover:bg-cotton border border-cotton text-xs font-bold text-bordeaux transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLeads ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-bordeaux text-white text-xs font-bold hover:opacity-95 transition-opacity shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Lead</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredLeads.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPasswordModalErr(null);
                setShowPasswordModal(true);
              }}
              title="Change Password"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-softpink hover:bg-cotton border border-cotton text-xs font-bold text-bordeaux transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Password</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-input-border/60 hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-xs font-bold text-muted transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {bannerError && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{bannerError}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="p-1 hover:bg-red-100 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <section aria-label="Lead statistics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-white rounded-card border border-cotton p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
              <span>Total Leads</span>
              <Users className="w-4 h-4 text-bordeaux" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-bordeaux mt-2">{stats.total}</p>
            <p className="text-[11px] text-muted mt-0.5">YogHer + GlowHer</p>
          </div>

          <div className="bg-white rounded-card border border-cotton p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
              <span>YogHer</span>
              <span className="w-2.5 h-2.5 rounded-full bg-bordeaux" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-bordeaux mt-2">{stats.yogher}</p>
            <p className="text-[11px] text-muted mt-0.5">Live Yoga Classes</p>
          </div>

          <div className="bg-white rounded-card border border-cotton p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
              <span>GlowHer</span>
              <Sparkles className="w-4 h-4 text-pink" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-bordeaux mt-2">{stats.glowher}</p>
            <p className="text-[11px] text-muted mt-0.5">Face Yoga & Guides</p>
          </div>

          <div className="bg-white rounded-card border border-cotton p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
              <span>Today (IST)</span>
              <Calendar className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-2">{stats.today}</p>
            <p className="text-[11px] text-muted mt-0.5">Submitted today</p>
          </div>

          <div className="col-span-2 sm:col-span-1 bg-white rounded-card border border-cotton p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
              <span>New / Pending</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-2">{stats.pending}</p>
            <p className="text-[11px] text-muted mt-0.5">Needs follow-up</p>
          </div>
        </section>

        {/* Filter & Search Toolbar */}
        <section className="bg-white rounded-card border border-cotton p-4 shadow-xs space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Page Tabs */}
            <div className="inline-flex flex-wrap gap-1.5 bg-softpink p-1 rounded-2xl border border-cotton/70">
              {(
                [
                  { key: "all", label: `All Pages (${stats.total})` },
                  { key: "yogher", label: `YogHer (${stats.yogher})` },
                  { key: "glowher", label: `GlowHer (${stats.glowher})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSourceFilter(tab.key)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    sourceFilter === tab.key
                      ? "bg-bordeaux text-white shadow-xs"
                      : "text-bordeaux hover:bg-cotton/50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search & Selects */}
            <div className="flex flex-col sm:flex-row gap-2.5 flex-1 lg:max-w-2xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  placeholder="Search name, phone, goal, time, notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-input-border/70 bg-softpink/40 text-sm text-bordeaux placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-bordeaux focus:bg-white"
                />
              </div>

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "all" | LeadStatus)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-input-border/70 bg-white text-xs font-bold text-bordeaux focus:outline-none focus:ring-2 focus:ring-bordeaux"
              >
                <option value="all">All Status</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="converted">Joined</option>
                <option value="not_interested">Not Interested</option>
              </select>

              <select
                aria-label="Filter by date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as "all" | "today" | "7d" | "30d")}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-input-border/70 bg-white text-xs font-bold text-bordeaux focus:outline-none focus:ring-2 focus:ring-bordeaux"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
            </div>
          </div>

          <div className="text-xs text-muted flex items-center justify-between pt-1 border-t border-cotton/50">
            <span>
              Showing <strong className="text-bordeaux">{filteredLeads.length}</strong> of{" "}
              <strong className="text-bordeaux">{leads.length}</strong> total leads
            </span>
            {(sourceFilter !== "all" || statusFilter !== "all" || dateFilter !== "all" || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSourceFilter("all");
                  setStatusFilter("all");
                  setDateFilter("all");
                  setSearchQuery("");
                }}
                className="text-xs font-bold text-bordeaux underline hover:opacity-80"
              >
                Reset filters
              </button>
            )}
          </div>
        </section>

        {/* Leads List */}
        {loadingLeads && leads.length === 0 ? (
          <div className="bg-white rounded-card border border-cotton p-12 text-center">
            <RefreshCw className="w-7 h-7 animate-spin text-bordeaux mx-auto mb-3" />
            <p className="text-sm font-semibold text-muted">Loading leads from database...</p>
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="bg-white rounded-card border border-cotton p-12 text-center">
            <Users className="w-9 h-9 text-cotton mx-auto mb-3" />
            <h2 className="text-base font-extrabold text-bordeaux">No matching leads found</h2>
            <p className="text-xs sm:text-sm text-muted mt-1 max-w-md mx-auto">
              Whenever visitors submit forms on YogHer or GlowHer, their details will appear here automatically.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block bg-white rounded-card border border-cotton shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-softpink/80 border-b border-cotton text-[11px] font-bold uppercase tracking-wider text-muted">
                      <th className="py-3.5 px-4">Date & Time (IST)</th>
                      <th className="py-3.5 px-4">Page</th>
                      <th className="py-3.5 px-4">Name</th>
                      <th className="py-3.5 px-4">WhatsApp / Phone</th>
                      <th className="py-3.5 px-4">Goal / Timing</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cotton/50 text-sm">
                    {filteredLeads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-softpink/35 transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs text-muted font-medium">
                          {formatDateIST(lead.created_at)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
                                lead.source_page === "yogher"
                                  ? "bg-bordeaux text-white"
                                  : "bg-cotton text-bordeaux border border-pink/40"
                              }`}
                            >
                              {lead.source_page === "yogher" ? "YogHer" : "GlowHer"}
                            </span>
                            {lead.form_type !== "hero_form" && (
                              <span className="text-[10px] font-semibold text-muted uppercase">
                                {lead.form_type === "pdf_download" ? "PDF Guide" : "Manual"}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-bordeaux">{lead.name}</div>
                          {lead.notes && (
                            <p className="text-xs text-muted line-clamp-1 mt-0.5 max-w-[220px]">
                              Note: {lead.notes}
                            </p>
                          )}
                          {(lead.utm_source || lead.utm_campaign) && (
                            <span className="inline-block mt-1 px-2 py-0.5 rounded bg-softpink text-[10px] font-semibold text-muted">
                              {[lead.utm_source, lead.utm_campaign].filter(Boolean).join(" / ")}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-bordeaux">{lead.phone}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyPhone(lead.id, lead.phone)}
                              title="Copy phone number"
                              className="p-1 rounded-md hover:bg-cotton text-muted hover:text-bordeaux transition-colors"
                            >
                              {copiedId === lead.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-bordeaux max-w-[210px]">
                          {lead.goal || lead.preferred_time || "—"}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <select
                            aria-label={`Status for ${lead.name}`}
                            value={lead.status}
                            disabled={updatingId === lead.id}
                            onChange={(e) =>
                              handleStatusChange(lead, e.target.value as LeadStatus)
                            }
                            className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-bordeaux cursor-pointer ${
                              STATUS_META[lead.status]?.selectClass || ""
                            }`}
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="converted">Joined</option>
                            <option value="not_interested">Not Interested</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={buildWhatsAppFollowUpUrl(lead)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Message on WhatsApp"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                            <a
                              href={`tel:${lead.phone.replace(/\s+/g, "")}`}
                              title="Call lead"
                              className="p-1.5 rounded-xl bg-softpink hover:bg-cotton text-bordeaux border border-cotton transition-colors"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                setNotesTarget(lead);
                                setNotesDraft(lead.notes || "");
                              }}
                              title="Edit Notes"
                              className="p-1.5 rounded-xl bg-softpink hover:bg-cotton text-bordeaux border border-cotton transition-colors"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(lead)}
                              title="Delete Lead"
                              className="p-1.5 rounded-xl hover:bg-red-50 text-muted hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile & Tablet Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:hidden">
              {filteredLeads.map((lead) => (
                <article
                  key={lead.id}
                  className="bg-white rounded-card border border-cotton p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                            lead.source_page === "yogher"
                              ? "bg-bordeaux text-white"
                              : "bg-cotton text-bordeaux"
                          }`}
                        >
                          {lead.source_page === "yogher" ? "YogHer" : "GlowHer"}
                        </span>
                        <span className="text-[11px] text-muted font-medium">
                          {formatDateIST(lead.created_at)}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-bordeaux mt-1.5">{lead.name}</h3>
                    </div>

                    <select
                      aria-label={`Status for ${lead.name}`}
                      value={lead.status}
                      disabled={updatingId === lead.id}
                      onChange={(e) => handleStatusChange(lead, e.target.value as LeadStatus)}
                      className={`px-2.5 py-1 rounded-xl border text-xs font-bold ${
                        STATUS_META[lead.status]?.selectClass || ""
                      }`}
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="converted">Joined</option>
                      <option value="not_interested">Not Interested</option>
                    </select>
                  </div>

                  <div className="text-xs space-y-1 text-muted">
                    <div className="flex items-center gap-2 text-bordeaux font-bold text-sm">
                      <span>{lead.phone}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(lead.id, lead.phone)}
                        className="p-1 rounded hover:bg-cotton text-muted"
                      >
                        {copiedId === lead.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    {(lead.goal || lead.preferred_time) && (
                      <p>
                        <strong className="text-bordeaux">
                          {lead.source_page === "glowher" ? "Timing/Guide:" : "Goal:"}
                        </strong>{" "}
                        {lead.goal || lead.preferred_time}
                      </p>
                    )}
                    {lead.notes && (
                      <p className="bg-softpink/70 p-2 rounded-xl text-bordeaux">
                        <strong>Note:</strong> {lead.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-cotton/60">
                    <a
                      href={buildWhatsAppFollowUpUrl(lead)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                    <a
                      href={`tel:${lead.phone.replace(/\s+/g, "")}`}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-softpink border border-cotton text-bordeaux text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setNotesTarget(lead);
                        setNotesDraft(lead.notes || "");
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-softpink border border-cotton text-bordeaux text-xs font-bold inline-flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Note</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(lead)}
                      className="min-h-[38px] p-2 rounded-xl text-muted hover:text-red-600 hover:bg-red-50"
                      aria-label="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>

      {/* Notes Modal */}
      {notesTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-bordeaux/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setNotesTarget(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-card-lg border border-cotton p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-bordeaux">
                Notes for {notesTarget.name}
              </h2>
              <button
                type="button"
                onClick={() => setNotesTarget(null)}
                className="p-1.5 rounded-full hover:bg-softpink text-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveNotes} className="space-y-4">
              <textarea
                rows={4}
                placeholder="Add call notes, follow-up date, batch assigned..."
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                className="w-full p-3 rounded-xl border border-input-border bg-white text-sm text-bordeaux focus:outline-none focus:ring-2 focus:ring-bordeaux"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNotesTarget(null)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-muted hover:bg-softpink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingNotes}
                  className="px-5 py-2 rounded-full bg-bordeaux text-white text-xs font-bold hover:opacity-95 disabled:opacity-60"
                >
                  {savingNotes ? "Saving..." : "Save Note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-bordeaux/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-card-lg border border-cotton p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-extrabold text-bordeaux">Delete Lead?</h2>
            <p className="text-sm text-muted">
              Remove <strong>{deleteTarget.name}</strong> ({deleteTarget.phone}) permanently from the backend?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-muted hover:bg-softpink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteLead}
                className="px-5 py-2 rounded-full bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Manual Lead Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-bordeaux/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-card-lg border border-cotton p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-bordeaux">Add Lead Manually</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-full hover:bg-softpink text-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddManualLead} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase text-bordeaux mb-1">
                  Program / Page
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["yogher", "glowher"] as const).map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setNewLeadSource(src)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        newLeadSource === src
                          ? "bg-bordeaux text-white border-bordeaux"
                          : "bg-softpink text-bordeaux border-cotton"
                      }`}
                    >
                      {src === "yogher" ? "YogHer" : "GlowHer"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-bordeaux mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Anjali Verma"
                  value={newLeadName}
                  onChange={(e) => setNewLeadName(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-input-border text-sm text-bordeaux"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-bordeaux mb-1">
                  WhatsApp Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={newLeadPhone}
                  onChange={(e) => setNewLeadPhone(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-input-border text-sm text-bordeaux"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-bordeaux mb-1">
                  {newLeadSource === "yogher" ? "Goal" : "Preferred Batch Timing"}
                </label>
                <input
                  type="text"
                  placeholder={newLeadSource === "yogher" ? "Weight loss / PCOS" : "Morning / Evening"}
                  value={newLeadDetail}
                  onChange={(e) => setNewLeadDetail(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-input-border text-sm text-bordeaux"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-muted hover:bg-softpink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingLead}
                  className="px-5 py-2 rounded-full bg-bordeaux text-white text-xs font-bold hover:opacity-95 disabled:opacity-60"
                >
                  {addingLead ? "Saving..." : "Save Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-bordeaux/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPasswordModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-card-lg border border-cotton p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-bordeaux">Change Admin Password</h2>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="p-1.5 rounded-full hover:bg-softpink text-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {passwordModalErr && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {passwordModalErr}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-bordeaux mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-input-border text-sm text-bordeaux"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-bordeaux mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-input-border text-sm text-bordeaux"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-muted hover:bg-softpink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="px-5 py-2 rounded-full bg-bordeaux text-white text-xs font-bold hover:opacity-95 disabled:opacity-60"
                >
                  {changingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
