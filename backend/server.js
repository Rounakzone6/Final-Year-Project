import "dotenv/config";
import express from "express";
import path from "path";
import cors from "cors";
import multer from "multer";
import connectDb from "./config/mongodb.js";
import connectCloudinary from "./config/cloudinary.js";
import adminRoute from "./router/adminRoute.js";
import stateRoute from "./router/stateRoute.js";
import cityRoute from "./router/cityRoute.js";
import collegeRoute from "./router/collegeRoute.js";
import hostelRoute from "./router/hostelRoute.js";
import pgRoute from "./router/pgRoute.js";
import messRoute from "./router/messRoute.js";
import reviewRoute from "./router/reviewRoute.js";
import ownerRoute from "./router/ownerRoute.js";
import contributeRoute from "./router/contributeRoute.js";
import swaggerSpec from "./config/swagger.js";
import { apiReference } from "@scalar/express-api-reference";
import { fileURLToPath } from "url";

const app = express();
const port = process.env.PORT || 4000;

connectCloudinary();

const dbReady = connectDb().catch((err) => {
  console.error("Initial MongoDB connection failed:", err.message);
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors(
    allowedOrigins.length > 0
      ? {
          origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
              return callback(null, true);
            }
            const err = new Error("Not allowed by CORS");
            err.statusCode = 403;
            return callback(err);
          },
          credentials: true,
        }
      : undefined
  )
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.send("Nestify API is running");
});

app.get("/health", (req, res) => {
  res.status(200).json({ success: true, status: "ok" });
});

app.get("/openapi.json", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.send(swaggerSpec);
});

app.use(
  "/api-docs",
  apiReference({
    content: swaggerSpec,
  })
);

app.use("/admin", adminRoute);
app.use("/state", stateRoute);
app.use("/city", cityRoute);
app.use("/college", collegeRoute);
app.use("/hostel", hostelRoute);
app.use("/pg", pgRoute);
app.use("/mess", messRoute);
app.use("/review", reviewRoute);
app.use("/owner", ownerRoute);
app.use("/contribute", contributeRoute);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

if (!process.env.VERCEL) {
  dbReady.then(() => {
    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  });
}

export default app;
