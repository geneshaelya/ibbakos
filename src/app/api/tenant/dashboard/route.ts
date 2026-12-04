import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateMissingInvoices, syncExpiredContracts } from "@/lib/contracts";

export async function GET() {
  await syncExpiredContracts();
  const user = await requireTenant();
  if (!user || !user.tenant) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const activeContract = await prisma.contract.findFirst({
    where: { tenantId: user.tenant.id, status: "aktif" },
    include: { room: true },
    orderBy: { createdAt: "desc" },
  });

  if (activeContract) {
    await generateMissingInvoices(activeContract.id);
  }

  const invoices = await prisma.invoice.findMany({
    where: {
      contract: { tenantId: user.tenant.id },
    },
    include: {
      payments: { orderBy: { createdAt: "desc" } },
      contract: { include: { room: true } },
    },
    orderBy: { dueDate: "desc" },
  });

  const complaints = await prisma.complaint.findMany({
    where: { tenantId: user.tenant.id },
    include: { room: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      portalToken: user.portalToken,
    },
    tenant: {
      id: user.tenant.id,
      fullName: user.tenant.fullName,
      phone: user.tenant.phone,
    },
    activeContract,
    invoices,
    complaints,
  });
}
