import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IChatRoom extends Document {
  name?: string;
  isGroup: boolean;
  members: Types.ObjectId[]; // user ids
  createdBy: Types.ObjectId;
  avatar?: string;
  meta?: any;
  createdAt: Date;
  updatedAt: Date;
}

const ChatRoomSchema = new Schema<IChatRoom>({
  name: { type: String },
  isGroup: { type: Boolean, default: false },
  members: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  avatar: { type: String },
  meta: { type: Schema.Types.Mixed },
}, { timestamps: true });

export default mongoose.model<IChatRoom>('ChatRoom', ChatRoomSchema);
