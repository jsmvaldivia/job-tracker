import type { Env } from "./env";
import type { Database } from "../db/client";

export type AppContext = {
  Bindings: Env;
  Variables: {
    db: Database;
  };
};
