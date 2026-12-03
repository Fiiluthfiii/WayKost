import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Administrator WayKost";
  if (!email || !password) throw new Error("ADMIN_EMAIL dan ADMIN_PASSWORD wajib diisi dari environment.");
  await prisma.user.upsert({ where: { email }, update: { name, passwordHash: await bcrypt.hash(password, 12), role: "ADMIN" }, create: { email, name, passwordHash: await bcrypt.hash(password, 12), role: "ADMIN" } });
  console.log(`Admin siap: ${email}`);
}

main().catch((error) => { console.error(error); process.exit(1); }).finally(() => prisma.$disconnect());
