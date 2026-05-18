import { PrismaClient, ProductCategory } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const products: {
  sku: string;
  name: string;
  description: string;
  category: ProductCategory;
  unit: string;
  basePrice: number;
  material?: string;
  dimensions?: string;
  quantity: number;
  minStock: number;
}[] = [
  {
    sku: "RAW-304-10MM",
    name: "304 Stainless Bar 10mm",
    description: "Grade 304 stainless steel round bar, 10mm diameter",
    category: "RAW_MATERIAL",
    unit: "kg",
    basePrice: 4.2,
    material: "304 SS",
    quantity: 2400,
    minStock: 500,
  },
  {
    sku: "SHT-316-2X1",
    name: "316 Sheet 2m × 1m × 2mm",
    description: "Marine-grade 316 stainless sheet",
    category: "SHEET",
    unit: "sheet",
    basePrice: 185,
    material: "316 SS",
    dimensions: "2000×1000×2mm",
    quantity: 120,
    minStock: 25,
  },
  {
    sku: "SHT-304-4X2",
    name: "304 Sheet 4m × 2m × 3mm",
    description: "Industrial 304 stainless sheet",
    category: "SHEET",
    unit: "sheet",
    basePrice: 420,
    material: "304 SS",
    dimensions: "4000×2000×3mm",
    quantity: 45,
    minStock: 15,
  },
  {
    sku: "PIPE-304-50",
    name: "304 Pipe 50mm SCH40",
    description: "Seamless stainless pipe 50mm nominal",
    category: "PIPE",
    unit: "meter",
    basePrice: 38,
    material: "304 SS",
    dimensions: "50mm SCH40",
    quantity: 800,
    minStock: 100,
  },
  {
    sku: "PIPE-316-80",
    name: "316 Pipe 80mm SCH40",
    description: "Corrosion-resistant 316 pipe",
    category: "PIPE",
    unit: "meter",
    basePrice: 72,
    material: "316 SS",
    dimensions: "80mm SCH40",
    quantity: 320,
    minStock: 60,
  },
  {
    sku: "FIN-MIX-VALVE",
    name: "Ball Valve Assembly SS",
    description: "Finished stainless ball valve assembly",
    category: "FINISHED",
    unit: "unit",
    basePrice: 145,
    material: "316 SS",
    quantity: 200,
    minStock: 40,
  },
  {
    sku: "CUS-TANKER-BASE",
    name: "Custom Tanker (base)",
    description: "Configurable stainless tanker — use 3D designer",
    category: "CUSTOM",
    unit: "unit",
    basePrice: 12500,
    material: "304/316 SS",
    quantity: 5,
    minStock: 2,
  },
];

async function main() {
  await prisma.activityLog.deleteMany();
  await prisma.productionTask.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.quotationItem.deleteMany();
  await prisma.quotation.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.productDesign.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.product.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("synergy123", 12);

  const admin = await prisma.user.create({
    data: {
      email: "admin@synergy.com",
      passwordHash,
      name: "Operations Admin",
      role: "ADMIN",
      company: "Synergy Steel",
    },
  });

  const staff = await prisma.user.create({
    data: {
      email: "staff@synergy.com",
      passwordHash,
      name: "Production Lead",
      role: "STAFF",
      company: "Synergy Steel",
    },
  });

  const customerUser = await prisma.user.create({
    data: {
      email: "customer@demo.com",
      passwordHash,
      name: "Alex Morgan",
      role: "CUSTOMER",
      phone: "+1 555 0100",
      company: "Morgan Transport Ltd",
    },
  });

  const customer = await prisma.customer.create({
    data: {
      userId: customerUser.id,
      name: customerUser.name,
      email: customerUser.email,
      phone: customerUser.phone,
      company: customerUser.company,
    },
  });

  for (const p of products) {
    const product = await prisma.product.create({
      data: {
        sku: p.sku,
        name: p.name,
        description: p.description,
        category: p.category,
        unit: p.unit,
        basePrice: p.basePrice,
        material: p.material,
        dimensions: p.dimensions,
        minStock: p.minStock,
        inventory: {
          create: {
            quantity: p.quantity,
            location: "Warehouse A",
            lastRestockedAt: new Date(),
          },
        },
      },
    });
    void product;
  }

  const sheet = await prisma.product.findFirst({
    where: { sku: "SHT-316-2X1" },
  });
  const pipe = await prisma.product.findFirst({
    where: { sku: "PIPE-304-50" },
  });

  const conversation = await prisma.conversation.create({
    data: {
      customerId: customer.id,
      channel: "WEB",
      subject: "Welcome",
      messages: {
        create: [
          {
            role: "assistant",
            content:
              "Welcome to Synergy! I can help with products, quotes, orders, and custom tanker designs.",
          },
        ],
      },
    },
  });

  if (sheet && pipe) {
    const { createQuotation } = await import("../src/lib/quotations");
    await createQuotation(customer.id, [
      { productId: sheet.id, description: sheet.name, quantity: 10 },
      { productId: pipe.id, description: pipe.name, quantity: 50 },
    ]);
  }

  const tankerProduct = await prisma.product.findFirst({
    where: { sku: "CUS-TANKER-BASE" },
  });

  const savedDesign = await prisma.productDesign.create({
    data: {
      customerId: customer.id,
      name: "3-Compartment Tanker",
      config: JSON.stringify({
        length: 8,
        diameter: 2.4,
        material: "316",
        compartments: 3,
        accessories: ["ladder", "manhole"],
      }),
    },
  });

  if (tankerProduct) {
    const { createQuotation } = await import("../src/lib/quotations");
    await createQuotation(
      customer.id,
      [
        {
          productId: tankerProduct.id,
          description: savedDesign.name,
          quantity: 1,
        },
      ],
      "Custom tanker per approved 3D design",
      savedDesign.id
    );
  }

  console.log("Seed complete.");
  console.log("  Admin:    admin@synergy.com / synergy123");
  console.log("  Staff:    staff@synergy.com / synergy123");
  console.log("  Customer: customer@demo.com / synergy123");
  console.log("  Conversation:", conversation.id);
  void admin;
  void staff;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
