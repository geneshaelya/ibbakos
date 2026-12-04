import { prisma } from "./prisma";

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function getPeriodStepMonths(billingPeriod: string): number {
  if (billingPeriod === "triwulan") return 3;
  if (billingPeriod === "tahunan") return 12;
  return 1; // bulanan
}

/**
 * Checks active contracts whose endDate has passed, marks them 'berakhir',
 * sets their room back to 'kosong', and deactivates the tenant's login account
 * while preserving any unpaid ('menunggak') invoices.
 */
export async function syncExpiredContracts() {
  const now = new Date();
  const expiredContracts = await prisma.contract.findMany({
    where: {
      status: "aktif",
      endDate: { lt: now },
    },
    include: {
      tenant: true,
    },
  });

  if (expiredContracts.length === 0) return 0;

  for (const contract of expiredContracts) {
    await prisma.$transaction(async (tx) => {
      await tx.contract.update({
        where: { id: contract.id },
        data: { status: "berakhir" },
      });

      await tx.room.update({
        where: { id: contract.roomId },
        data: { status: "kosong" },
      });

      if (contract.tenant.userId) {
        await tx.user.update({
          where: { id: contract.tenant.userId },
          data: {
            isActive: false,
            portalToken: null,
          },
        });
      }
    });
  }

  return expiredContracts.length;
}

/**
 * Generates due period invoices for all active contracts without duplicating
 * existing periodKey entries.
 */
export async function generateMissingInvoices(targetContractId?: string) {
  const now = new Date();
  const contracts = await prisma.contract.findMany({
    where: {
      status: "aktif",
      ...(targetContractId ? { id: targetContractId } : {}),
    },
    include: {
      invoices: true,
    },
  });

  let createdCount = 0;

  for (const contract of contracts) {
    const stepMonths = getPeriodStepMonths(contract.billingPeriod);
    const existingKeys = new Set(contract.invoices.map((inv) => inv.periodKey));

    let cursor = new Date(contract.startDate);
    let periodIndex = 1;

    // Generate all periods up to current date (or at least Period 1) that are before endDate
    while (cursor <= contract.endDate && (periodIndex === 1 || cursor <= now)) {
      const year = cursor.getFullYear();
      const month = cursor.getMonth();
      const periodKey = `${year}-${String(month + 1).padStart(2, "0")}-p${periodIndex}`;

      if (!existingKeys.has(periodKey)) {
        const monthName = MONTH_NAMES_ID[month];
        const periodLabel =
          stepMonths === 1
            ? `${monthName} ${year}`
            : `Periode ${periodIndex} (${monthName} ${year})`;

        const dueDate = new Date(cursor);
        dueDate.setDate(dueDate.getDate() + 7); // 7 days grace period from period start

        await prisma.invoice.create({
          data: {
            contractId: contract.id,
            periodLabel,
            periodKey,
            dueDate,
            amount: contract.contractPrice,
            paidAmount: 0,
            remainingAmount: contract.contractPrice,
            status: "belum_dibayar",
          },
        });
        createdCount++;
      }

      const nextCursor = new Date(cursor);
      nextCursor.setMonth(nextCursor.getMonth() + stepMonths);
      cursor = nextCursor;
      periodIndex++;

      if (periodIndex > 60) break; // safety guard
    }
  }

  return createdCount;
}
