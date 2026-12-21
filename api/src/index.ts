import express from "express";

const app = express();

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
  console.log(`[api] listening on port ${PORT}`);
});
