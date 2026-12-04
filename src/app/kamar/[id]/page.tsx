import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { syncExpiredContracts } from "@/lib/contracts";
import RoomDetailClient from "@/components/RoomDetailClient";

export const dynamic = "force-dynamic";

export default async function RoomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await syncExpiredContracts();
  const { id } = await params;

  const room = await prisma.room.findUnique({
    where: { id },
  });

  if (!room) {
    notFound();
  }

  const waNumber = process.env.NEXT_PUBLIC_WA_NUMBER || "6281234567890";

  return <RoomDetailClient room={room} waNumber={waNumber} />;
}
