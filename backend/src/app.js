import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
    res.status(200).json({ message: "Server is healthy" });
});

//routers

import userRoutes from "./routes/user.route.js";
import businessRoutes from "./routes/business.route.js";

app.use("/businesses", businessRoutes);
app.use("/users", userRoutes);

export default app;