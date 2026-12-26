// Augments Express's Request type so the auth middleware can attach the
// authed CHW's id for downstream handlers, without widening every handler's
// req.body/params to `any` the way replacing the whole Request type would.
import "express";

declare global {
  namespace Express {
    interface Request {
      chwId?: string;
    }
  }
}
