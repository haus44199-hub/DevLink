import "dotenv/config";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { pool } from "./db.js";

try {
  const schemaUrl = new URL("../schema.sql", import.meta.url);
  const schema = await readFile(fileURLToPath(schemaUrl), "utf8");
  await pool.query(schema);
  const expectedTables = ["users", "tasks", "resumes", "responses"];
  const result = await pool.query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = current_schema() AND table_name = ANY($1::text[])`,
    [expectedTables]
  );
  const presentTables = new Set(result.rows.map((row) => row.table_name));
  const missingTables = expectedTables.filter((table) => !presentTables.has(table));
  if (missingTables.length) {
    throw new Error(`Migration did not create required tables: ${missingTables.join(", ")}`);
  }
  console.info(`Database schema is up to date: ${expectedTables.join(", ")}.`);
} catch (error) {
  console.error("Database migration failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
