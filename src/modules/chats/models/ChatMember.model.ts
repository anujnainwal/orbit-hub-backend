import mongoose, { Schema, Document, Types } from "mongoose";

export interface IChatMember extends Document {
  roomId: Types.ObjectId;
  userId: Types.ObjectId;
  role: "member" | "admin" | "owner";
  joinedAt: Date;
  mutedUntil?: Date | null;
}

const ChatMemberSchema = new Schema<IChatMember>({
  roomId: { type: Schema.Types.ObjectId, ref: "ChatRoom", required: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  role: { type: String, enum: ["member", "admin", "owner"], default: "member" },
  joinedAt: { type: Date, default: Date.now },
  mutedUntil: { type: Date, default: null },
});

ChatMemberSchema.index({ roomId: 1, userId: 1 }, { unique: true });

export default mongoose.model<IChatMember>("ChatMember", ChatMemberSchema);
