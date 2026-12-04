export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateInput(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().split("T")[0];
}

export function formatRemainingDuration(endDate: Date | string): {
  label: string;
  daysLeft: number;
  isExpired: boolean;
  isExpiringSoon: boolean;
} {
  const end = typeof endDate === "string" ? new Date(endDate) : endDate;
  const now = new Date();
  const diffMs = end.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysLeft <= 0) {
    return {
      label: "Masa sewa berakhir",
      daysLeft: 0,
      isExpired: true,
      isExpiringSoon: false,
    };
  }

  const months = Math.floor(daysLeft / 30);
  const remDays = daysLeft % 30;

  let label = "";
  if (months > 0 && remDays > 0) {
    label = `${months} bulan ${remDays} hari lagi`;
  } else if (months > 0) {
    label = `${months} bulan lagi`;
  } else {
    label = `${daysLeft} hari lagi`;
  }

  return {
    label,
    daysLeft,
    isExpired: false,
    isExpiringSoon: daysLeft <= 14,
  };
}

export function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export const INVOICE_STATUS_META: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  belum_dibayar: {
    label: "Belum Dibayar",
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
  },
  menunggu_verifikasi: {
    label: "Menunggu Verifikasi",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  menunggak: {
    label: "Menunggak",
    bg: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-200",
  },
  lunas: {
    label: "Lunas",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
};

export const COMPLAINT_STATUS_META: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  menunggu: {
    label: "Menunggu",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  sedang_diproses: {
    label: "Sedang Diproses",
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
  },
  selesai: {
    label: "Selesai",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
};
