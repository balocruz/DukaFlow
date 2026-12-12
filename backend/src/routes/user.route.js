import { registerUser, loginUser } from "../controllers/user.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import express from "express";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", protect, (req, res) => {
    res.status(200).json({ user: req.user });
});

export default router;