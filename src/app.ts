import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { authRoute } from "./modules/auth/auth.route";

const app: Application = express();

// Middleware
app.use(express.json());
//Routes
app.use("/api/v1/auth", authRoute);

// Root route
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running on root route",
    data: null,
  });
});

export default app;