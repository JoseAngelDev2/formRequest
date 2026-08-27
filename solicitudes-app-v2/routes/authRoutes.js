import { Router } from "express";
import { login, logout, estado } from "../controllers/authController.js";

const router = Router();

router.post("/login", login);
router.post("/logout", logout);
router.get("/estado", estado);

export default router;
