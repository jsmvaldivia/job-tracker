import { beforeAll } from "vitest";
import crypto from "node:crypto";

beforeAll(() => {
  if (!globalThis.crypto) {
    globalThis.crypto = crypto as unknown as Crypto;
  }
});
