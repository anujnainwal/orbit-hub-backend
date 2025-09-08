import mongoose, { Schema, Document, Model } from "mongoose";

export type Visibility = "private" | "public" | "shared";

export interface ITodo extends Document {
  title: string;
  description?: string;
  deadline?: Date | null;
  tags: string[];
  priority?: "low" | "medium" | "high";
  completed: boolean;
  owner: mongoose.Types.ObjectId;
  likes: mongoose.Types.ObjectId[];
  visibility: Visibility;
  sharedWith?: mongoose.Types.ObjectId[]; // user ids
}

const TodoSchema: Schema<ITodo> = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: null },
    deadline: { type: Date, default: null },
    tags: { type: [String], default: [] },
    priority: { type: String, enum: ["low", "medium", "high"], default: "low" },
    completed: { type: Boolean, default: false },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    likes: { type: [Schema.Types.ObjectId], ref: "User", default: [] },
    visibility: {
      type: String,
      enum: ["private", "public", "shared"],
      default: "private",
    },
    sharedWith: { type: [Schema.Types.ObjectId], ref: "User", default: [] },
  },
  { timestamps: true }
);

// Index for owner for fast queries
TodoSchema.index({ owner: 1, createdAt: -1 });

const TodoModel: Model<ITodo> = mongoose.model<ITodo>("Todo", TodoSchema);

export default TodoModel;
