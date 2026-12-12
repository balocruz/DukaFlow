import app from "./app.js";
import connectDB from "./config/database.js";
import dotenv from "dotenv";

dotenv.config({
  path: "./.env",
});
const startServer = async () => {
  try {

    await connectDB();

    app.on("error", (err) => {
      console.error("Error starting the server:", err);
    });

    app.listen(process.env.PORT || 9000, () => {
      console.log(`Server is running on port ${process.env.PORT || 9000}`);
    });

  } catch (error) {
    console.error("Error starting the server:", error);
  }
};
startServer();
