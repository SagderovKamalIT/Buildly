import pg from "pg";

const connectionString = process.env.DATABASE_URL;
const password = process.env.BUILDLY_PROGRESS_DB_PASSWORD;
if (!connectionString || !password || password.length < 24) {
  throw new Error("Set DATABASE_URL and a progress role password of at least 24 characters");
}

const client = new pg.Client({ connectionString });
try {
  await client.connect();
  await client.query("SELECT pg_advisory_lock(194823603)");
  const role = await client.query("SELECT 1 FROM pg_roles WHERE rolname = 'buildly_progress_app'");
  if (!role.rowCount) {
    const result = await client.query<{ command: string }>(
      "SELECT format('CREATE ROLE buildly_progress_app LOGIN PASSWORD %L', $1::text) AS command", [password],
    );
    await client.query(result.rows[0].command);
  }
  const database = await client.query("SELECT 1 FROM pg_database WHERE datname = 'buildly_progress'");
  if (!database.rowCount) await client.query("CREATE DATABASE buildly_progress");
  await client.query("REVOKE CONNECT ON DATABASE buildly_progress FROM PUBLIC");
  await client.query("GRANT CONNECT ON DATABASE buildly_progress TO buildly_progress_app");
  console.log("Buildly progress database and role are ready");
} catch {
  throw new Error("Progress database provisioning failed. Check administrator access and existing role configuration.");
} finally {
  await client.end();
}
