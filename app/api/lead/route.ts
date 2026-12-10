import { NextResponse } from "next/server";
import { saveLeadToBackend } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      phone,
      goal,
      preferredTime,
      page,
      formType,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_content,
    } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { error: "Name and phone number are required." },
        { status: 400 }
      );
    }

    const sourcePage = page === "glowher" ? "glowher" : "yogher";

    const saved = await saveLeadToBackend({
      source_page: sourcePage,
      form_type: formType === "pdf_download" ? "pdf_download" : "hero_form",
      name: String(name),
      phone: String(phone),
      goal: goal || null,
      preferred_time: preferredTime || null,
      utm_source: utm_source || null,
      utm_medium: utm_medium || null,
      utm_campaign: utm_campaign || null,
      utm_content: utm_content || null,
    });

    const webhookUrl = process.env.LEAD_WEBHOOK_URL;
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            phone,
            goal: goal || null,
            preferredTime: preferredTime || null,
            page: sourcePage,
            utm_source: utm_source || "",
            utm_medium: utm_medium || "",
            utm_campaign: utm_campaign || "",
            utm_content: utm_content || "",
            timestamp: new Date().toISOString(),
          }),
        });
      } catch (webhookErr) {
        console.error("Error forwarding lead to webhook:", webhookErr);
      }
    }

    return NextResponse.json({
      success: true,
      savedToDatabase: saved,
      message: "Lead received successfully.",
    });
  } catch (err) {
    console.error("Lead submission error:", err);
    return NextResponse.json(
      { error: "Failed to process lead submission." },
      { status: 500 }
    );
  }
}
