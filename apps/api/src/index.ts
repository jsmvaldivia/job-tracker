import { Hono } from "hono";
import { cors } from "hono/cors";
import { authMiddleware } from "./middleware/auth";
import { errorMiddleware } from "./middleware/error";
import { dbMiddleware } from "./middleware/db";
import { envMiddleware } from "./middleware/env";
import { auth } from "./routes/auth";
import { applications } from "./routes/applications";
import { contacts } from "./routes/contacts";
import { events } from "./routes/events";
import { ai } from "./routes/ai";
import type { Env } from "./types/env";

const app = new Hono<{ Bindings: Env }>();

app.use("*", errorMiddleware());
app.use("*", envMiddleware());
app.use(
  "*",
  cors({
    origin: (origin, c) => {
      const allowed = c.env.ALLOWED_ORIGIN;
      if (allowed) return origin === allowed ? origin : "";
      return origin;
    },
    credentials: true,
  }),
);
app.use("/api/*", authMiddleware());
app.use("/api/v1/*", dbMiddleware());

app.route("/api/v1/auth", auth);
app.route("/api/v1/applications", applications);
app.route("/api/v1", contacts);
app.route("/api/v1", events);
app.route("/api/v1/ai", ai);

export default app;
