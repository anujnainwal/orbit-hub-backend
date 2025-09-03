import dotenv from "dotenv";
import app from "./app";
import { connectToDB } from "./config/connectToDB";
import { generateAccessToken } from "./utils/token.util";

dotenv.config();

const PORT = process.env.PORT || 8080;
const HOST = process.env.HOST || "0.0.0.0";
const ENV = process.env.NODE_ENV || "development";

connectToDB();

app.listen(PORT, () => {
  const serverUrl = `http://localhost:${PORT}`;
  const healthUrl = `${serverUrl}/health-check`;

  console.log("===========================================");
  console.log("🚀 Server Started Successfully!");
  console.log("📅 Boot Time:", new Date().toLocaleString());
  console.log("🌍 Environment:", ENV);
  console.log("🔌 Host:", HOST);
  console.log("📡 Port:", PORT);
  console.log("📎 Base URL:", serverUrl);
  console.log("🩺 Health Check:", healthUrl);
  console.log("===========================================");
});
