import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { cleanEnv, sendMail } from "@/lib/mailer";

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// CONTACT_NOTIFY_EMAIL takes one address or a comma-separated list;
// without it, notifications go to the sending mailbox (MS_SENDER_EMAIL).
const getNotifyRecipients = () => {
  const configured = cleanEnv(process.env.CONTACT_NOTIFY_EMAIL)
    .split(",")
    .map((address) => cleanEnv(address))
    .filter(Boolean);
  if (configured.length > 0) return configured;
  const sender = cleanEnv(process.env.MS_SENDER_EMAIL);
  return sender ? [sender] : [];
};

const FONT = "font-family:Arial,sans-serif";

interface Enquiry {
  name: string;
  email: string;
  whatsapp?: string;
  service: string;
  message: string;
}

// Enquiry details for the sales team (CONTACT_NOTIFY_EMAIL). Reply goes to the visitor.
async function sendTeamNotification(enquiry: Enquiry, recipients: string[]) {
  const rows: [string, string][] = [
    ["Name", enquiry.name],
    ["Email", enquiry.email],
    ["WhatsApp", enquiry.whatsapp || "-"],
    ["Service", enquiry.service],
  ];
  await sendMail({
    to: recipients,
    replyTo: enquiry.email,
    subject: `New contact enquiry: ${enquiry.name} (${enquiry.service})`,
    html: `
      <h2 style="${FONT};color:#003366">New contact form submission</h2>
      <table style="${FONT};font-size:14px;border-collapse:collapse">
        ${rows
          .map(
            ([label, value]) =>
              `<tr><td style="padding:6px 12px 6px 0;color:#64748b"><b>${label}</b></td><td style="padding:6px 0">${escapeHtml(String(value))}</td></tr>`
          )
          .join("")}
      </table>
      <p style="${FONT};font-size:14px;color:#64748b;margin-top:16px"><b>Message</b></p>
      <p style="${FONT};font-size:14px;white-space:pre-wrap">${escapeHtml(String(enquiry.message))}</p>
    `,
  });
}

// Acknowledgement to the visitor. Deliberately does not repeat their message, so
// the form cannot be used to send arbitrary text to arbitrary addresses.
// Replies go to the sales team rather than the unmonitored noreply mailbox.
async function sendVisitorConfirmation(
  enquiry: Pick<Enquiry, "name" | "email" | "service">,
  replyTo?: string
) {
  const name = escapeHtml(String(enquiry.name).slice(0, 80));
  const service = escapeHtml(String(enquiry.service).slice(0, 120));
  await sendMail({
    to: enquiry.email,
    replyTo,
    subject: "We've received your enquiry - Livik Tech",
    html: `
      <div style="${FONT};font-size:15px;color:#334155;line-height:1.6;max-width:560px">
        <h2 style="color:#003366;margin:0 0 16px">Thank you for contacting us</h2>
        <p>Hi ${name},</p>
        <p>We've received your enquiry about <b>${service}</b>. Our team will review it and get back to you within 24 hours.</p>
        <p>If you need to add anything, just reply to this email.</p>
        <p style="margin-top:24px">Regards,<br><b>Livik Tech</b></p>
      </div>
    `,
  });
}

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

    if (typeof email !== "string" || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
      return NextResponse.json(
        { error: "Invalid email address" },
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

    // Both emails are sent from the MS_SENDER_EMAIL mailbox (noreply@liviktech.com).
    // The submission is already saved, so a mail failure is logged rather than
    // returned as an error to the visitor; one failing does not stop the other.
    const notifyRecipients = getNotifyRecipients();
    const [teamResult, visitorResult] = await Promise.allSettled([
      sendTeamNotification({ name, email, whatsapp, service, message }, notifyRecipients),
      sendVisitorConfirmation({ name, email, service }, notifyRecipients[0]),
    ]);

    if (teamResult.status === "rejected") {
      console.error("Contact submission saved, but team notification failed:", teamResult.reason);
    }
    if (visitorResult.status === "rejected") {
      console.error("Contact submission saved, but visitor confirmation failed:", visitorResult.reason);
    }

    return NextResponse.json(
      {
        success: true,
        data: newSubmission,
        emailSent: teamResult.status === "fulfilled",
        confirmationSent: visitorResult.status === "fulfilled",
      },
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
