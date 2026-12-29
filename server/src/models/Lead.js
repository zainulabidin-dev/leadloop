import mongoose from "mongoose";
const noteSchema = new mongoose.Schema({ text: { type: String, required: true, trim: true }, at: String }, { _id: false });
const schema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true },
  company: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true, default: "" },
  phone: { type: String, trim: true, default: "" },
  source: { type: String, enum: ["Website", "Referral", "LinkedIn", "Email", "Phone", "Other"], default: "Other", index: true },
  stage: { type: String, enum: ["New", "Contacted", "Qualified", "Proposal", "Won", "Lost"], default: "New", index: true },
  value: { type: Number, min: 0, default: 0 },
  owner: { type: String, default: "Unassigned", index: true },
  nextFollowUp: { type: String, index: true },
  notes: [noteSchema],
  createdAt: String,
  updatedAt: String,
}, { versionKey: false });
schema.index({ stage: 1, nextFollowUp: 1 });
export const Lead = mongoose.models.Lead || mongoose.model("Lead", schema);
