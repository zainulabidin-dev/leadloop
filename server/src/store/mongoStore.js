import mongoose from "mongoose";
import { Lead } from "../models/Lead.js";
const clean = (d) => { if (!d) return null; const o = d.toObject ? d.toObject() : d; delete o._id; return o; };
export class MongoStore {
  constructor(uri) { this.uri = uri; }
  async connect() { await mongoose.connect(this.uri); await Lead.init(); }
  async disconnect() { await mongoose.disconnect(); }
  async list() { return (await Lead.find().lean()).map(clean); }
  async insert(l) { return clean(await Lead.create(l)); }
  async update(id, p) { return clean(await Lead.findOneAndUpdate({ id }, p, { new: true, runValidators: true })); }
  async remove(id) { return !!(await Lead.findOneAndDelete({ id })); }
}
