import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import { env } from "./config/env.js";

const app = express();
app.use(helmet());
app.use(cors());
if (env.NODE_ENV !== "test") app.use(morgan("dev"));

// Webhook routes must be mounted before express.json() to preserve raw bytes.
app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "failoverpay" });
});
app.use(express.json({ limit: "100kb" }));

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const status = typeof err?.status === "number" ? err.status : 500;
  res.status(status).json({
    error: status >= 500 ? "Internal server error" : err.message
  });
};
app.use(errorHandler);

export default app;
