import User from "../models/user.model.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

export const registerUser = async (req, res) => {
  try {
    const { username, password, email } = req.body;
    if (!username || !password || !email) {
      return res.status(400).json({ message: "All fields are required" });
    }
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "Username or email already exists" });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const newUser = new User({
      username: username,
      email: email,
      password: hashedPassword,
    });
    await newUser.save();
    res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    console.error("Error registering user:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


export const loginUser = async (req,res)=>{
    try{
        const { identifier, password } = req.body;
        if(!identifier || !password){
          return res.status(400).json({ message: "All fields are required" });
       }
        const user = await User.findOne({ $or: [{ username: identifier }, { email: identifier }] });
        if(!user ){
          return res.status(401).json({ message: "Invalid email/username or password" });
       }
        const isMatch = await bcrypt.compare(password, user.password);
       const isActive = user.isActive;
       
      
        if(!isMatch){
            return res.status(401).json({ message: "Invalid email/username or password" });
        }
        if(!isActive){
            return res.status(403).json({ message: "Account is inactive. Please contact support." });
        }
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "24h" });
        return res.status(200).json({ message: "Login successful", token });
    } catch (err) {
        console.error("Error logging in user:", err);
        res.status(500).json({ message: "Internal server error"});
    }
}