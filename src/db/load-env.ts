/**
 * Loads environment for standalone scripts (seed, catalogue sync).
 *
 * Next.js loads .env.local on its own; a `tsx` script does not. This module is
 * imported first so `process.env` is populated before any pool is created.
 * Existing variables are never overwritten, so a real shell export wins.
 */
import { config } from "dotenv";

config({ path: ".env.local", override: false });
config({ path: ".env", override: false });
