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
import categoryRouter from "./routes/category.route.js";
import productRouter from "./routes/product.route.js";
import stockRouter from "./routes/stock.route.js";

app.use("/businesses", businessRoutes);
app.use("/users", userRoutes);
app.use("/category", categoryRouter);
app.use("/products", productRouter);
app.use("/stocks",stockRouter);

export default app;