import express from "express";
import dotenv from "dotenv";
dotenv.config();
import cookieParser from "cookie-parser";
// allows backend to take data from only that frontend 
import cors from "cors";

import authRoutes from "./routes/auth.route.js";
import userRoutes from "./routes/user.route.js";
import chatRoute  from "./routes/chat.route.js";
import { connectDB } from "./lib/db.js";

const app = express();
const PORT = process.env.PORT

// cors allows frontend of only origin URL to take data from backend
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,  // allow frontend to send cookies
  })
);

// this line is used so that we can receive the response from the user in json format
// Agar request body me JSON data aa raha hai, to use automatically parse (samajh) karlo.
app.use(express.json());
app.use(cookieParser());

// this are authentication routes
app.use("/api/auth", authRoutes);

// this are user routes
app.use("/api/users", userRoutes);

// this are chat routes
app.use("/api/chat", chatRoute);

app.listen(PORT,() => {
    console.log(`Server is running on port ${PORT}`);
    connectDB();
});