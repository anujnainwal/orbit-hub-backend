import { Router } from "express";
import * as authController from "../controllers/registerAuth.controller";

const authRouter = Router();

authRouter.post("/register", authController.register);
authRouter.post("/login", authController.login);
authRouter.post("/forgot-password", authController.forgotPassword);
authRouter.post("/reset-password", authController.resetPassword);
authRouter.post("/logout", authController.logout);

export default authRouter;
