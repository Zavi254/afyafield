import { Router, type Router as ExpressRouter } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { registerDevice } from "../controllers/device.controller.js";

export const deviceRouter: ExpressRouter = Router();

deviceRouter.post("/", requireAuth, registerDevice);
