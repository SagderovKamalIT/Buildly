import { readFile } from "node:fs/promises";
import pg from "pg";

const isProgress = process.argv[2] === "progress";
const variable = isProgress ? "BUILDLY_PROGRESS_DATABASE_URL" : "DATABASE_URL";
const connectionString = process.env[variable];
if (!connectionString) throw new Error(`${variable} is required`);

const client = new pg.Client({ connectionString });
try {
  const migrations = isProgress ? ["001-progress.sql"] : ["001-auth.sql", "002-yandex-id.sql"];
  await client.connect();
  if (isProgress) {
    const { rows } = await client.query<{ name: string }>("SELECT current_database() AS name");
    if (rows[0].name !== "buildly_progress") throw new Error("Progress migration requires the buildly_progress database");
  }
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(194823601)");
  for (const migration of migrations) {
    await client.query(await readFile(new URL(migration, import.meta.url), "utf8"));
  }
  await client.query("COMMIT");
  console.log(isProgress ? "Buildly progress schema is ready" : "Buildly auth schema is ready");
} finally {
  await client.end();
}
