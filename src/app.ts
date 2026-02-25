import express from "express";
import cors from "cors";
import session from "express-session";
import { config } from "./config/env";
import menuRoutes from "./routes/menu.routes";
import orderRoutes from "./routes/order.routes";
import cartRoutes from "./routes/cart.routes";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const allowed =
        config.corsOrigins.includes("*") || config.corsOrigins.includes(origin);
      cb(null, allowed ? origin : false);
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(
  session({
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: config.sessionMaxAgeMs,
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

app.use("/menu", menuRoutes);
app.use("/orders", orderRoutes);
app.use("/cart", cartRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
});

app.use(errorHandler);

export default app;
