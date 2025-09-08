import dotenv from "dotenv";
import app from "./app";
import { connectToDB } from "./config/connectToDB";
import emailService from "./services/third-party/email/nodemailer.service";
import {
  welcomeTemplate,
  buildTemplatePayload,
} from "./services/third-party/email/templates";

dotenv.config();

const PORT = process.env.PORT || 8080;
const HOST = process.env.HOST || "0.0.0.0";
const ENV = process.env.NODE_ENV || "development";

connectToDB();

app.listen(PORT, () => {
  const serverUrl = `http://localhost:${PORT}`;
  const healthUrl = `${serverUrl}/health-check`;

  // console.log("===========================================");
  // // Send startup test email when EMAIL_TEST_TO is set and not in production
  // const emailTestTo = process.env.EMAIL_TEST_TO;
  // const skipEmailTest = process.env.NODE_ENV === "production";

  // if (emailTestTo && !skipEmailTest) {
  //   (async () => {
  //     try {
  //       const tpl = welcomeTemplate({
  //         name: "Dev",
  //         actionUrl: process.env.CLIENT_URL,
  //       });
  //       const payload = buildTemplatePayload(tpl);
  //       const result = await emailService.sendMail({
  //         to: emailTestTo,
  //         ...payload,
  //       });
  //       console.info("Startup test email sent:", result?.messageId || result);
  //     } catch (err) {
  //       console.error("Startup test email failed:", err);
  //     }
  //   })();
  // }
  console.log("🚀 Server Started Successfully!");
  console.log("📅 Boot Time:", new Date().toLocaleString());
  console.log("🌍 Environment:", ENV);
  console.log("🔌 Host:", HOST);
  console.log("📡 Port:", PORT);
  console.log("📎 Base URL:", serverUrl);
  console.log("🩺 Health Check:", healthUrl);
  console.log("===========================================");
});
