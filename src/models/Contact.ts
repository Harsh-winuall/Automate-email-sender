import mongoose, { Schema, model, models } from "mongoose";

export interface ContactTemplate {
  userId: mongoose.Types.ObjectId; // link to logged-in user
  name: string;
  email: string;
  tags: string[];
}

const contactSchema = new Schema<ContactTemplate>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    tags: [{ type: String }],
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export const Contact =
  models.Contact || model<ContactTemplate>("Contact", contactSchema);
