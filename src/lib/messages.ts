import { prisma } from "./prisma";

/** Jumlah pesan kontak yang belum dibaca. Kalau database gagal diakses, kembalikan 0 supaya halaman tetap tampil. */
export async function countUnreadMessages() {
  try {
    return await prisma.message.count({ where: { status: "UNREAD" } });
  } catch {
    return 0;
  }
}
