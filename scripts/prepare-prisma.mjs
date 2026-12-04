import fs from "node:fs";
import path from "node:path";

const schemaPath = path.join(process.cwd(), "prisma", "schema.prisma");
const envPath = path.join(process.cwd(), ".env");

let dbUrl = process.env.DATABASE_URL || "";

if (!dbUrl && fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  const match = envContent.match(/^DATABASE_URL\s*=\s*["']?([^"'\r\n]+)["']?/m);
  if (match) dbUrl = match[1].trim();
}

const isPostgres =
  dbUrl.startsWith("postgresql://") || dbUrl.startsWith("postgres://");
const targetProvider = isPostgres ? "postgresql" : "sqlite";

const schema = fs.readFileSync(schemaPath, "utf8");
const updated = schema.replace(
  /provider\s*=\s*"(sqlite|postgresql)"/,
  `provider = "${targetProvider}"`
);

if (schema !== updated) {
  fs.writeFileSync(schemaPath, updated, "utf8");
  console.log(`[prepare-prisma] datasource provider set to "${targetProvider}"`);
} else {
  console.log(`[prepare-prisma] datasource provider already "${targetProvider}"`);
}
