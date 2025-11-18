// app/api/email/send-bulk/route.ts
import { NextResponse } from "next/server";
import { Contact } from "@/models/Contact";
import { EmailTemplate } from "@/models/EmailTemplate";
import { SentEmail } from "@/models/SentEmail";
import dbConnect from "@/lib/db";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/authOptions";
import { sendEmail } from "@/lib/email";
import { EmailCredential } from "@/models/EmailCredential";
import { decrypt } from "@/lib/encryption";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const { templateId, variables = {}, recipients = [], tag, sendFollowUp } =
    await req.json();

  const userId = new mongoose.Types.ObjectId(session.user.id);

  // Fetch contacts by tag if provided
  let finalRecipients = [...recipients];
  if (tag) {
    const contacts = await Contact.find({ userId, tags: tag });
    finalRecipients = [...finalRecipients, ...contacts.map((c) => c.email)];
  }
  finalRecipients = [...new Set(finalRecipients)]; // remove duplicates

  // Get template
  const template = await EmailTemplate.findById(templateId);
  if (!template) {
    return NextResponse.json({ error: "Template not found" }, { status: 404 });
  }

  // Fetch creds
  const creds = await EmailCredential.findOne({ userId });
  if (!creds) {
    return NextResponse.json(
      { error: "Email credentials not set for this user." },
      { status: 400 }
    );
  }
  const decryptedPassword = decrypt(creds.encryptedPassword);

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  const sent: any[] = [];

  try {
    for (const email of finalRecipients) {
      let subject = template.subject;
      let body = template.body;

      // Replace placeholders
      if (variables && typeof variables === "object") {
        for (const [key, value] of Object.entries(variables)) {
          const placeholder = `{{${key}}}`;
          const safeValue = String(value).replace(/\$/g, "$$$$");
          subject = subject.replace(new RegExp(placeholder, "g"), safeValue);
          body = body.replace(new RegExp(placeholder, "g"), safeValue);
        }
      }

      // Unique emailId
      const emailId = new mongoose.Types.ObjectId().toString();

      // Add tracking pixel
      body += `<img src="${baseUrl}/api/track/open?id=${emailId}" width="1" height="1" />`;

      const formattedBody = `<div style="font-family: Arial, sans-serif; font-size: 14px; color: #333;">${body.replace(
        /\n/g,
        "<br>"
      )}</div>`;

      // Send
      await sendEmail({
        from: creds.email,
        to: email,
        subject,
        html: formattedBody,
        appPassword: decryptedPassword,
      });

      // Log in SentEmail collection
      const record = await SentEmail.create({
        _id: emailId,
        templateId: template._id,
        recipient: email,
        subject,
        body,
        category: template.category,
        variables,
        userId,
        sendFollowUp,
      });
      sent.push(record);
    }

    return NextResponse.json({ success: true, count: sent.length, sent });
  } catch (err) {
    console.error("Bulk send failed:", err);
    return NextResponse.json(
      { error: "Failed to send bulk email" },
      { status: 500 }
    );
  }
}
