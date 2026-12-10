import { readFile } from "node:fs/promises";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required");

const client = new pg.Client({ connectionString });
try {
  const sql = await readFile(new URL("./001-auth.sql", import.meta.url), "utf8");
  await client.connect();
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(194823601)");
  await client.query(sql);
  await client.query("COMMIT");
  console.log("Buildly auth schema is ready");
} finally {
  await client.end();
}
