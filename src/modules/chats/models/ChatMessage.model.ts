import mongoose, { Schema, Document, Types } from "mongoose";

export interface IChatMessage extends Document {
  roomId: Types.ObjectId;
  sender: Types.ObjectId;
  text?: string;
  attachments?: { url: string; type?: string }[];
  reactions?: { userId: Types.ObjectId; reaction: string }[];
  readBy?: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    roomId: {
      type: Schema.Types.ObjectId,
      ref: "ChatRoom",
      required: true,
      index: true,
    },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String },
    attachments: [{ url: String, type: String }],
    reactions: [
      {
        userId: { type: Schema.Types.ObjectId, ref: "User" },
        reaction: String,
      },
    ],
    readBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

export default mongoose.model<IChatMessage>("ChatMessage", ChatMessageSchema);
