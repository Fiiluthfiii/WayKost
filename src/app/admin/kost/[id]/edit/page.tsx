import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import KostForm from "@/components/KostForm";
export const dynamic = "force-dynamic";
export default async function EditKostPage({ params }: { params: { id: string } }) { const kost = await prisma.kost.findUnique({ where: { id: params.id } }); if (!kost) notFound(); return <KostForm initial={kost} />; }
