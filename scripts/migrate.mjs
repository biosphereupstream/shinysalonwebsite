import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const rootDir = process.cwd();
const envPath = path.join(rootDir, ".env.local");

if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Missing DATABASE_URL or DATABASE_URL_UNPOOLED");
  process.exit(1);
}

const sqlPath = path.join(rootDir, "apps", "api", "migrations", "001_init.sql");
const sql = fs.readFileSync(sqlPath, "utf8");

const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(sql);
  const { rows } = await client.query(`
    SELECT
      (SELECT count(*) FROM public.services) AS services,
      (SELECT count(*) FROM public.site_content) AS site_content,
      (SELECT count(*) FROM public.gallery_items) AS gallery_items,
      (SELECT count(*) FROM public.admin_users) AS admin_users
  `);
  console.log("Migration & seed complete:", rows[0]);
} finally {
  await client.end();
}
