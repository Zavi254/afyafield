import { Router, type Router as ExpressRouter } from "express";
import { login } from "../controllers/auth.controller.js";

export const authRouter: ExpressRouter = Router();

authRouter.post("/login", login);
