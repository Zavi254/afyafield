import "dotenv/config";
import express from "express";
import { authRouter } from "./routes/auth.routes.js";

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
  console.log(`[api] listening on port ${PORT}`);
});
