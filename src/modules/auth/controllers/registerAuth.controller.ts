import { Request, Response } from "express";
import UserModel from "../../users/Users.model";
import AuthModel from "../models/Auth.model";
import jwt from "jsonwebtoken";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validations/authValidation";
import { responseHelper } from "../../../utils/responseHelper";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../../../utils/token.util";

export const register = async (req: Request, res: Response) => {
  try {
    // 1️⃣ Validate input with Zod
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return responseHelper.validationError(res, firstError.message);
    }

    const { email, password, ...rest } = parsed.data;

    // 2️⃣ Check if email already exists
    const existingUser = await UserModel.findOne({ email });
    if (existingUser) {
      return responseHelper.error(res, "Email already registered");
    }

    // 4️⃣ Create new user
    const user = new UserModel({ email, password, ...rest });
    await user.save();

    // 5️⃣ Create registration session (optional, for audit or analytics)
    await AuthModel.create({
      userId: user._id,
      deviceType: req.body.deviceType || "web",
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
      fcmToken: req.body.fcmToken,
      refreshToken: null,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day
      revoked: false,
    });

    // 6️⃣ Generate tokens
    const accessToken = generateAccessToken({
      userId: user._id,
      email: user.email,
      role: user.role,
    });
    const refreshToken = generateRefreshToken({
      userId: user._id,
      email: user.email,
      role: user.role,
    });

    // Set secure HTTP-only cookies
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 15 * 60 * 1000, // 15 minutes
    });
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    return responseHelper.created(res, userResponse, "Registration successful");
  } catch (err) {
    console.error("Registration Error:", err);
    return responseHelper.serverError(res, "Registration failed");
  }
};
// Login Controller
export const login = async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return responseHelper.validationError(
        res,
        parsed.error.issues[0].message
      );
    }
    const { email, password } = parsed.data;
    const user = await UserModel.findOne({ email });
    if (!user || !user.password) {
      return responseHelper.unauthorized(res, "Invalid credentials");
    }
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return responseHelper.unauthorized(res, "Invalid credentials");
    }
    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user._id,
      email: user.email,
      role: user.role,
    });
    const refreshToken = generateRefreshToken({
      userId: user._id,
      email: user.email,
      role: user.role,
    });
    // Save login session in AuthModel (multi-device)
    await AuthModel.create({
      userId: user._id,
      refreshToken,
      deviceType: req.body.deviceType || "web",
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
      fcmToken: req.body.fcmToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      revoked: false,
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true, // 🔒 prevents JavaScript access (XSS protection)
      secure: process.env.NODE_ENV === "production", // only over HTTPS in prod
      sameSite: "none", // CSRF protection (none | lax | none)

      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });
    // Set secure HTTP-only cookies
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "none",
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    return responseHelper.success(
      res,
      { user: userResponse },
      "Login successful"
    );
  } catch (err) {
    return responseHelper.serverError(res, "Login failed");
  }
};

// Forgot Password Controller
export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return responseHelper.validationError(
        res,
        parsed.error.issues[0].message
      );
    }
    const { email } = parsed.data;
    const user = await UserModel.findOne({ email });
    if (!user) {
      return responseHelper.notFound(res, "User not found");
    }
    // Generate reset token
    const resetToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET!, {
      expiresIn: "1h",
    });
    user.resetPasswordToken = resetToken;
    user.resetPasswordTokenExpire = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
    // TODO: Send email with resetToken (implement email service)
    return responseHelper.success(res, null, "Password reset email sent");
  } catch (err) {
    return responseHelper.serverError(res, "Failed to send reset email");
  }
};

// Reset Password Controller
export const resetPassword = async (req: Request, res: Response) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return responseHelper.validationError(
        res,
        parsed.error.issues[0].message
      );
    }
    const { password, token } = parsed.data;
    const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);
    const user = await UserModel.findById(decoded.id);
    if (
      !user ||
      user.resetPasswordToken !== token ||
      !user.resetPasswordTokenExpire ||
      user.resetPasswordTokenExpire < new Date()
    ) {
      return responseHelper.unauthorized(res, "Invalid or expired reset token");
    }
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordTokenExpire = undefined;
    await user.save();
    return responseHelper.success(res, null, "Password reset successful");
  } catch (err) {
    return responseHelper.serverError(res, "Password reset failed");
  }
};

// Logout Controller
export const logout = async (req: Request, res: Response) => {
  try {
    const refreshToken = req.body.refreshToken;
    if (!refreshToken) {
      return responseHelper.badRequest(res, "Refresh token required");
    }
    const authSession = await AuthModel.findOne({ refreshToken });
    if (!authSession) {
      return responseHelper.notFound(res, "Session not found");
    }
    authSession.revoked = true;
    authSession.revokedAt = new Date();
    await authSession.save();
    return responseHelper.success(res, null, "Logged out successfully");
  } catch (err) {
    return responseHelper.serverError(res, "Logout failed");
  }
};
