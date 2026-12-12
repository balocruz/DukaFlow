import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

export async function protect(req, res, next) {
  const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({message: "Authorization header missing or malformed"});
    }
    const token = authHeader.split(" ")[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select("-password");

        if (!user) {
            return res.status(401).json({message: "User not found"});
        }
        if(!user.isActive){
            return res.status(403).json({ message: "Account is inactive. Please contact support." });
        }
        req.user = user;
        next();
    } catch (err) {
        if(err instanceof jwt.TokenExpiredError || err instanceof jwt.JsonWebTokenError || err instanceof jwt.NotBeforeError){
            return res.status(401).json({message: "Invalid or expired token"});
        }
        console.error("Error verifying token:", err);
        return res.status(500).json({message: "Internal server error"});
    }
}