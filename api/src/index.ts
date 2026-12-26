import "dotenv/config";
import express, { type ErrorRequestHandler } from "express";
import { authRouter } from "./routes/auth.routes.js";
import { deviceRouter } from "./routes/device.routes.js";

const app = express();
app.use(express.json());

const handleJsonParseError: ErrorRequestHandler = (err, _req, res, next) => {
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  next(err);
};
app.use(handleJsonParseError);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);
app.use("/devices", deviceRouter);

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
  console.log(`[api] listening on port ${PORT}`);
});
