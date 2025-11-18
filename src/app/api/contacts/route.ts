import { NextResponse } from "next/server";
import { Contact } from "@/models/Contact";
import dbConnect from "@/lib/db";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/authOptions";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await dbConnect();
  const userObjectId = new mongoose.Types.ObjectId(session.user.id);

  const contacts = await Contact.find({ userId: userObjectId });
  return NextResponse.json(contacts);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await dbConnect();
  const body = await req.json();
  const userObjectId = new mongoose.Types.ObjectId(session.user.id);

  try {
    const contact = await Contact.create({
      userId: userObjectId,
      name: body.name,
      email: body.email,
      tags: body.tags || [],
    });

    return NextResponse.json(contact);
  } catch (err) {
    return NextResponse.json({ error: "Failed to create contact" }, { status: 500 });
  }
}
