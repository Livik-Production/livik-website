import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, whatsapp, service, message } = body;

    // Basic validation
    if (!name || !email || !service || !message) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Save to database
    const newSubmission = await prisma.contactSubmission.create({
      data: {
        name,
        email,
        whatsapp: whatsapp || null,
        service,
        message,
      },
    });

    // Notify the team. The submission is already saved, so a mail failure is
    // logged rather than returned as an error to the visitor.
    let emailSent = true;
    try {
      const rows: [string, string][] = [
        ["Name", name],
        ["Email", email],
        ["WhatsApp", whatsapp || "-"],
        ["Service", service],
      ];
      await sendMail({
        to: process.env.CONTACT_NOTIFY_EMAIL || process.env.MS_SENDER_EMAIL || "",
        replyTo: email,
        subject: `New contact enquiry: ${name} (${service})`,
        html: `
          <h2 style="font-family:Arial,sans-serif;color:#003366">New contact form submission</h2>
          <table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">
            ${rows
              .map(
                ([label, value]) =>
                  `<tr><td style="padding:6px 12px 6px 0;color:#64748b"><b>${label}</b></td><td style="padding:6px 0">${escapeHtml(String(value))}</td></tr>`
              )
              .join("")}
          </table>
          <p style="font-family:Arial,sans-serif;font-size:14px;color:#64748b;margin-top:16px"><b>Message</b></p>
          <p style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${escapeHtml(String(message))}</p>
        `,
      });
    } catch (mailError) {
      emailSent = false;
      console.error("Contact submission saved, but notification email failed:", mailError);
    }

    return NextResponse.json(
      { success: true, data: newSubmission, emailSent },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error saving contact submission:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
