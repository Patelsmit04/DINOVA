import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import fs from "fs";
import path from "path";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Force clear the cache for this reload
globalForPrisma.prisma = undefined;

function getDatabasePath(): string {
  const isVercel = process.env.VERCEL === "1" || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
  
  if (isVercel) {
    const tmpDbPath = "/tmp/dev.db";
    const srcDbPath = path.join(process.cwd(), "prisma", "dev.db");
    
    try {
      if (!fs.existsSync(tmpDbPath) || fs.statSync(tmpDbPath).size === 0) {
        if (fs.existsSync(srcDbPath) && fs.statSync(srcDbPath).size > 0) {
          fs.copyFileSync(srcDbPath, tmpDbPath);
        }
      }
    } catch (e) {
      console.error("Failed to copy sqlite db to /tmp:", e);
    }
    
    return tmpDbPath;
  }
  
  return path.join(process.cwd(), "prisma", "dev.db");
}

function createPrismaClient() {
  const dbPath = getDatabasePath();
  const adapter = new PrismaBetterSqlite3({
    url: `file:${dbPath}`,
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

