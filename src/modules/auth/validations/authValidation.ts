import * as z from "zod";
//user register
export const registerSchema = z.object({
  firstname: z.string().min(2, "First name must be at least 2 characters"),
  lastname: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["user", "technician"]).optional(),
  deviceId: z.uuid().optional(),
  deviceType: z.enum(["ios", "android", "web"]).optional(),
  fcmToken: z.string().optional(),
  userAgent: z.string().optional(),
  ipAddress: z.union([z.ipv4(), z.ipv6()]).optional(),
});
