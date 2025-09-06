import mongoose, { Schema, Document, Model } from "mongoose";
import bcrypt from "bcrypt";

export type AuthProvider = "local" | "google" | "facebook" | "apple";

export interface IUser extends Document {
  firstname: string;
  lastname: string;
  email: string;
  password?: string;
  role: "user" | "technician";
  authProvider: AuthProvider;
  providerId?: string; // social login ID
  profilePicture?: string;
  isVerified: boolean;
  resetPasswordToken?: String;
  resetPasswordTokenExpire?: Date;

  comparePassword(password: string): Promise<boolean>;
}

const userSchema: Schema<IUser> = new Schema(
  {
    firstname: { type: String, required: true },
    lastname: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String },
    role: { type: String, enum: ["user", "technician"], default: "user" },
    authProvider: {
      type: String,
      enum: ["local", "google", "facebook", "apple"],
      default: "local",
    },
    providerId: { type: String, default: null },
    profilePicture: { type: String, default: null },
    isVerified: { type: Boolean, default: false },
    resetPasswordToken: String,
    resetPasswordTokenExpire: Date,
  },
  { timestamps: true }
);

userSchema.pre<IUser>("save", async function (next) {
  if (!this.isModified("password") || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = async function (
  password: string
): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(password, this.password);
};

userSchema.index({ email: 1 });

const UserModel: Model<IUser> = mongoose.model<IUser>("User", userSchema);
export default UserModel;
