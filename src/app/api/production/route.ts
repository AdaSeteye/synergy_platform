import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/auth";

export async function GET() {
  const session = await requireSession(["ADMIN", "STAFF"]);
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const tasks = await prisma.productionTask.findMany({
    include: {
      order: { include: { customer: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ tasks });
}

export async function PATCH(req: Request) {
  const session = await requireSession(["ADMIN", "STAFF"]);
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = z
    .object({
      taskId: z.string(),
      status: z
        .enum([
          "PLANNED",
          "IN_PROGRESS",
          "QUALITY_CHECK",
          "COMPLETED",
          "ON_HOLD",
        ])
        .optional(),
      progress: z.number().int().min(0).max(100).optional(),
      assignedTo: z.string().optional(),
      materialUsed: z.string().optional(),
    })
    .parse(await req.json());

  const task = await prisma.productionTask.update({
    where: { id: body.taskId },
    data: {
      status: body.status,
      progress: body.progress,
      assignedTo: body.assignedTo,
      materialUsed: body.materialUsed,
      startedAt:
        body.status === "IN_PROGRESS" ? new Date() : undefined,
      completedAt:
        body.status === "COMPLETED" ? new Date() : undefined,
    },
    include: { order: true },
  });

  if (body.status === "COMPLETED" && body.progress === 100) {
    const pending = await prisma.productionTask.count({
      where: {
        orderId: task.orderId,
        status: { not: "COMPLETED" },
      },
    });
    if (pending === 0) {
      await prisma.order.update({
        where: { id: task.orderId },
        data: { status: "READY" },
      });
    }
  }

  return NextResponse.json({ task });
}
