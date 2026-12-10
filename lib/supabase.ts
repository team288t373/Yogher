import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://qbmfrwopcbcstknxwcxk.supabase.co";

export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_OmXc36ZlUrSjpGnI00VD9Q_kKpxEcb8";

export type LeadSourcePage = "yogher" | "glowher";
export type LeadFormType = "hero_form" | "pdf_download" | "manual";
export type LeadStatus = "new" | "contacted" | "converted" | "not_interested";

export interface LeadRecord {
  id: string;
  created_at: string;
  updated_at: string;
  source_page: LeadSourcePage;
  form_type: LeadFormType;
  name: string;
  phone: string;
  goal: string | null;
  preferred_time: string | null;
  status: LeadStatus;
  notes: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  page_url: string | null;
}

export interface NewLeadPayload {
  source_page: LeadSourcePage;
  form_type?: LeadFormType;
  name: string;
  phone: string;
  goal?: string | null;
  preferred_time?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_content?: string | null;
  page_url?: string | null;
}

// Browser / Admin client (persists Admin Auth JWT cleanly across reloads)
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

/**
 * Persists a lead directly to the shared YogHer & GlowHer Supabase backend.
 * Uses `keepalive: true` and a 1.5s race cap so leads are reliably saved
 * even when followed immediately by an external WhatsApp redirect.
 */
export async function saveLeadToBackend(payload: NewLeadPayload): Promise<boolean> {
  const row = {
    source_page: payload.source_page,
    form_type: payload.form_type || "hero_form",
    name: payload.name.trim(),
    phone: payload.phone.trim(),
    goal: payload.goal || null,
    preferred_time: payload.preferred_time || null,
    utm_source: payload.utm_source || null,
    utm_medium: payload.utm_medium || null,
    utm_campaign: payload.utm_campaign || null,
    utm_content: payload.utm_content || null,
    page_url: payload.page_url || null,
  };

  const postRequest = fetch(`${SUPABASE_URL}/rest/v1/leads`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    keepalive: true,
    body: JSON.stringify(row),
  })
    .then((res) => res.ok)
    .catch((err) => {
      console.warn("Lead save notice:", err);
      return false;
    });

  const timeout = new Promise<boolean>((resolve) => {
    setTimeout(() => resolve(false), 1500);
  });

  return Promise.race([postRequest, timeout]);
}
