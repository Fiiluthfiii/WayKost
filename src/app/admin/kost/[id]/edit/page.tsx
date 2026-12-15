import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import KostForm from "@/components/KostForm";
export const dynamic = "force-dynamic";
export default async function EditKostPage({ params }: { params: { id: string } }) { const kost = await prisma.kost.findFirst({ where: { id: params.id, deletedAt: null } }); if (!kost) notFound(); return <KostForm initial={kost} />; }
