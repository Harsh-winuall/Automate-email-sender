import { NextResponse } from "next/server";
import { Contact } from "@/models/Contact";
import dbConnect from "@/lib/db";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/authOptions";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const userObjectId = new mongoose.Types.ObjectId(session.user.id);

  const contact = await Contact.findOne({ _id: params.id, userId: userObjectId });
  if (!contact) return NextResponse.json({ error: "Contact not found" }, { status: 404 });

  return NextResponse.json(contact);
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const body = await req.json();
  const userObjectId = new mongoose.Types.ObjectId(session.user.id);

  try {
    const updated = await Contact.findOneAndUpdate(
      { _id: params.id, userId: userObjectId },
      body,
      { new: true }
    );
    if (!updated) return NextResponse.json({ error: "Contact not found" }, { status: 404 });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Failed to update contact" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const userObjectId = new mongoose.Types.ObjectId(session.user.id);

  try {
    const deleted = await Contact.findOneAndDelete({
      _id: params.id,
      userId: userObjectId,
    });
    if (!deleted) return NextResponse.json({ error: "Contact not found" }, { status: 404 });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete contact" }, { status: 500 });
  }
}
