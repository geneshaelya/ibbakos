import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database Ibba Kos...");

  // Clear existing data in safe order
  await prisma.inquiry.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.contract.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.room.deleteMany();
  await prisma.user.deleteMany();

  const adminHash = await bcrypt.hash("admin123", 10);
  const tenantHash = await bcrypt.hash("sari123", 10);
  const budiHash = await bcrypt.hash("budi123", 10);
  const dimasHash = await bcrypt.hash("dimas123", 10);

  const admin = await prisma.user.create({
    data: {
      username: "admin",
      email: "admin@ibbakos.id",
      passwordHash: adminHash,
      role: "admin",
      isActive: true,
    },
  });

  // Unified facilities shared across all 10 rooms
  const STANDARD_FACILITIES = JSON.stringify([
    "Kamar Mandi Dalam",
    "Kasur & Bantal",
    "Lemari 2 Pintu + Cermin",
    "Jendela Kaca Jungkit",
    "Token Listrik Pribadi",
    "WiFi",
    "Halaman Parkir Luas",
    "CCTV",
    "Area Jemur Gabung",
    "Sampah Gratis",
  ]);

  const STANDARD_IMAGES = JSON.stringify([
    "/images/rooms/kamar-utama.jpg",
    "/images/rooms/kamar-depan.jpg",
    "/images/rooms/kamar-mandi.jpg",
  ]);

  // Create 10 rooms (5 Lantai 1, 5 Lantai 2) with identical facilities
  const roomsData = [
    {
      roomNumber: "101",
      type: "Standard",
      floor: 1,
      priceMonthly: 1000000,
      status: "dihuni",
      facilities: STANDARD_FACILITIES,
      description:
        "Kamar khusus wanita di lantai 1, dekat Kampus 2 Politeknik Negeri Ujung Pandang. Dilengkapi lantai keramik marmer putih, kamar mandi dalam, kasur, lemari bercermin, dan token listrik pribadi.",
      images: STANDARD_IMAGES,
    },
    {
      roomNumber: "102",
      type: "Standard",
      floor: 1,
      priceMonthly: 1000000,
      status: "kosong",
      facilities: STANDARD_FACILITIES,
      description:
        "Kamar siap huni khusus wanita di lantai 1, dekat Kampus 2 PNUP. Lingkungan tenang, akses parkir luas, CCTV, area jemur bersama, dan sampah gratis.",
      images: STANDARD_IMAGES,
    },
    {
      roomNumber: "103",
      type: "Standard",
      floor: 1,
      priceMonthly: 1000000,
      status: "kosong",
      facilities: STANDARD_FACILITIES,
      description:
        "Kamar khusus wanita di lantai 1 dengan pencahayaan alami, jendela kaca jungkit, kamar mandi dalam bersih, dan fasilitas lengkap seragam.",
      images: STANDARD_IMAGES,
    },
    {
      roomNumber: "104",
      type: "Standard",
      floor: 1,
      priceMonthly: 1000000,
      status: "kosong",
      facilities: STANDARD_FACILITIES,
      description:
        "Kamar khusus wanita di lantai 1, cocok untuk mahasiswi Kampus 2 PNUP maupun karyawati. Halaman parkir luas, CCTV, dan layanan sampah gratis.",
      images: STANDARD_IMAGES,
    },
    {
      roomNumber: "105",
      type: "Standard",
      floor: 1,
      priceMonthly: 1000000,
      status: "kosong",
      facilities: STANDARD_FACILITIES,
      description:
        "Kamar khusus wanita di lantai 1 dengan fasilitas lengkap: kamar mandi dalam, kasur & bantal, lemari 2 pintu bercermin, dan token listrik pribadi.",
      images: STANDARD_IMAGES,
    },
    {
      roomNumber: "201",
      type: "Standard",
      floor: 2,
      priceMonthly: 1000000,
      status: "dihuni",
      facilities: STANDARD_FACILITIES,
      description:
        "Kamar khusus wanita di lantai 2 yang tenang dengan sirkulasi udara baik, kamar mandi dalam pribadi, dan akses mudah ke area jemur bersama.",
      images: STANDARD_IMAGES,
    },
    {
      roomNumber: "202",
      type: "Standard",
      floor: 2,
      priceMonthly: 1000000,
      status: "kosong",
      facilities: STANDARD_FACILITIES,
      description:
        "Unit lantai 2 siap huni khusus wanita, dekat Kampus 2 PNUP Makassar. Lantai keramik marmer bersih, WiFi, CCTV, dan parkir luas.",
      images: STANDARD_IMAGES,
    },
    {
      roomNumber: "203",
      type: "Standard",
      floor: 2,
      priceMonthly: 1000000,
      status: "dihuni",
      facilities: STANDARD_FACILITIES,
      description:
        "Kamar tenang khusus wanita di lantai 2, nyaman untuk belajar dan istirahat dengan jam berkunjung tamu maksimal pukul 22.00 WITA.",
      images: STANDARD_IMAGES,
    },
    {
      roomNumber: "204",
      type: "Standard",
      floor: 2,
      priceMonthly: 1000000,
      status: "kosong",
      facilities: STANDARD_FACILITIES,
      description:
        "Kamar siap huni khusus wanita di lantai 2 dengan fasilitas seragam: kamar mandi dalam, lemari bercermin, kasur, WiFi, dan sampah gratis.",
      images: STANDARD_IMAGES,
    },
    {
      roomNumber: "205",
      type: "Standard",
      floor: 2,
      priceMonthly: 1000000,
      status: "kosong",
      facilities: STANDARD_FACILITIES,
      description:
        "Kamar khusus wanita di lantai 2, dekat Kampus 2 Politeknik Negeri Ujung Pandang. Bersih, aman dengan CCTV, dan halaman parkir luas.",
      images: STANDARD_IMAGES,
    },
  ];

  const rooms = [];
  for (const r of roomsData) {
    rooms.push(await prisma.room.create({ data: r }));
  }

  // Create Tenant Users & Tenants
  const sariUser = await prisma.user.create({
    data: {
      username: "sari",
      email: "sari.wijaya@gmail.com",
      passwordHash: tenantHash,
      role: "tenant",
      isActive: true,
      portalToken: crypto.randomBytes(24).toString("hex"),
    },
  });

  const sariTenant = await prisma.tenant.create({
    data: {
      userId: sariUser.id,
      fullName: "Sari Wijaya",
      phone: "081234567801",
      nik: "3273014505990001",
      emergencyContact: "Ibu Ratna (081299887766)",
    },
  });

  const budiUser = await prisma.user.create({
    data: {
      username: "budi_p",
      email: "budi.pratama@gmail.com",
      passwordHash: budiHash,
      role: "tenant",
      isActive: true,
      portalToken: crypto.randomBytes(24).toString("hex"),
    },
  });

  const budiTenant = await prisma.tenant.create({
    data: {
      userId: budiUser.id,
      fullName: "Budi Pratama",
      phone: "081345678902",
      nik: "3273021208970004",
      emergencyContact: "Pak Hendra (081311223344)",
    },
  });

  const dimasUser = await prisma.user.create({
    data: {
      username: "dimas",
      email: "dimas.arya@gmail.com",
      passwordHash: dimasHash,
      role: "tenant",
      isActive: true,
      portalToken: crypto.randomBytes(24).toString("hex"),
    },
  });

  const dimasTenant = await prisma.tenant.create({
    data: {
      userId: dimasUser.id,
      fullName: "Dimas Arya",
      phone: "085712345603",
      nik: "3273052103010002",
      emergencyContact: "Kakak Rina (085799001122)",
    },
  });

  const now = new Date();
  const twoMonthsAgo = new Date(now);
  twoMonthsAgo.setMonth(now.getMonth() - 2);
  const oneMonthAgo = new Date(now);
  oneMonthAgo.setMonth(now.getMonth() - 1);
  const fourMonthsLater = new Date(now);
  fourMonthsLater.setMonth(now.getMonth() + 4);
  const tenMonthsLater = new Date(now);
  tenMonthsLater.setMonth(now.getMonth() + 10);

  // Contracts
  const sariContract = await prisma.contract.create({
    data: {
      roomId: rooms[0].id, // 101
      tenantId: sariTenant.id,
      startDate: twoMonthsAgo,
      endDate: fourMonthsLater,
      contractPrice: 1500000,
      billingPeriod: "bulanan",
      status: "aktif",
    },
  });

  const budiContract = await prisma.contract.create({
    data: {
      roomId: rooms[3].id, // 201
      tenantId: budiTenant.id,
      startDate: oneMonthAgo,
      endDate: tenMonthsLater,
      contractPrice: 2100000,
      billingPeriod: "bulanan",
      status: "aktif",
    },
  });

  const dimasContract = await prisma.contract.create({
    data: {
      roomId: rooms[5].id, // 203
      tenantId: dimasTenant.id,
      startDate: oneMonthAgo,
      endDate: fourMonthsLater,
      contractPrice: 1150000,
      billingPeriod: "bulanan",
      status: "aktif",
    },
  });

  // Invoices & Payments for Sari
  const sariInv1 = await prisma.invoice.create({
    data: {
      contractId: sariContract.id,
      periodLabel: "Oktober 2026",
      periodKey: "2026-10-p1",
      dueDate: twoMonthsAgo,
      amount: 1500000,
      paidAmount: 1500000,
      remainingAmount: 0,
      status: "lunas",
    },
  });

  await prisma.payment.create({
    data: {
      invoiceId: sariInv1.id,
      senderName: "Sari Wijaya",
      transferDate: twoMonthsAgo,
      amount: 1500000,
      proofUrl: "/images/sample-transfer.svg",
      status: "sah",
      adminNote: "Dana masuk BCA sesuai nominal.",
      verifiedAt: twoMonthsAgo,
      verifiedById: admin.id,
    },
  });

  const sariInv2 = await prisma.invoice.create({
    data: {
      contractId: sariContract.id,
      periodLabel: "November 2026",
      periodKey: "2026-11-p2",
      dueDate: oneMonthAgo,
      amount: 1500000,
      paidAmount: 1500000,
      remainingAmount: 0,
      status: "lunas",
    },
  });

  await prisma.payment.create({
    data: {
      invoiceId: sariInv2.id,
      senderName: "Sari Wijaya",
      transferDate: oneMonthAgo,
      amount: 1500000,
      proofUrl: "/images/sample-transfer.svg",
      status: "sah",
      adminNote: "Terverifikasi lunas.",
      verifiedAt: oneMonthAgo,
      verifiedById: admin.id,
    },
  });

  await prisma.invoice.create({
    data: {
      contractId: sariContract.id,
      periodLabel: "Desember 2026",
      periodKey: "2026-12-p3",
      dueDate: new Date(now.getFullYear(), now.getMonth(), 10),
      amount: 1500000,
      paidAmount: 0,
      remainingAmount: 1500000,
      status: "belum_dibayar",
    },
  });

  // Invoices & Pending Payment for Budi
  const budiInv1 = await prisma.invoice.create({
    data: {
      contractId: budiContract.id,
      periodLabel: "November 2026",
      periodKey: "2026-11-p1",
      dueDate: oneMonthAgo,
      amount: 2100000,
      paidAmount: 2100000,
      remainingAmount: 0,
      status: "lunas",
    },
  });

  await prisma.payment.create({
    data: {
      invoiceId: budiInv1.id,
      senderName: "Budi Pratama",
      transferDate: oneMonthAgo,
      amount: 2100000,
      proofUrl: "/images/sample-transfer.svg",
      status: "sah",
      verifiedAt: oneMonthAgo,
      verifiedById: admin.id,
    },
  });

  const budiInv2 = await prisma.invoice.create({
    data: {
      contractId: budiContract.id,
      periodLabel: "Desember 2026",
      periodKey: "2026-12-p2",
      dueDate: new Date(now.getFullYear(), now.getMonth(), 10),
      amount: 2100000,
      paidAmount: 0,
      remainingAmount: 2100000,
      status: "menunggu_verifikasi",
    },
  });

  await prisma.payment.create({
    data: {
      invoiceId: budiInv2.id,
      senderName: "Budi Pratama",
      transferDate: now,
      amount: 2100000,
      proofUrl: "/images/sample-transfer.svg",
      status: "menunggu_verifikasi",
    },
  });

  // Invoices for Dimas (1 menunggak)
  await prisma.invoice.create({
    data: {
      contractId: dimasContract.id,
      periodLabel: "November 2026",
      periodKey: "2026-11-p1",
      dueDate: oneMonthAgo,
      amount: 1150000,
      paidAmount: 650000,
      remainingAmount: 500000,
      status: "menunggak",
    },
  });

  // Expenses
  await prisma.expense.createMany({
    data: [
      {
        date: oneMonthAgo,
        category: "Listrik",
        description: "Token & tagihan listrik area umum kos",
        amount: 650000,
        receiptUrl: "/images/sample-receipt.svg",
        recordedById: admin.id,
      },
      {
        date: now,
        category: "Internet",
        description: "Tagihan WiFi Biznet 100 Mbps bulanan",
        amount: 450000,
        receiptUrl: "/images/sample-receipt.svg",
        recordedById: admin.id,
      },
      {
        date: now,
        category: "Kebersihan",
        description: "Iuran sampah & peralatan kebersihan lorong",
        amount: 175000,
        receiptUrl: "/images/sample-receipt.svg",
        recordedById: admin.id,
      },
    ],
  });

  // Complaints
  await prisma.complaint.createMany({
    data: [
      {
        tenantId: sariTenant.id,
        roomId: rooms[0].id,
        title: "AC Kurang Dingin Saat Siang",
        category: "AC",
        description:
          "Filter AC sepertinya kotor, angin keluar kecil dan butuh waktu lama untuk dingin.",
        photoUrl: "/images/sample-complaint.svg",
        status: "menunggu",
      },
      {
        tenantId: budiTenant.id,
        roomId: rooms[3].id,
        title: "Keran Wastafel Menetes",
        category: "Air/Plumbing",
        description:
          "Keran kamar mandi sedikit menetes meskipun sudah diputar kencang.",
        photoUrl: "/images/sample-complaint.svg",
        status: "sedang_diproses",
        adminResponse: "Tukang dijadwalkan datang besok pukul 10.00 WIB.",
      },
    ],
  });

  console.log("Seed selesai! Admin: admin / admin123 | Penghuni: sari / sari123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
