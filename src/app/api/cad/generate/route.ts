import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getCadUnavailableMessage,
  isCadRuntimeAvailable,
} from "@/lib/cad-capabilities";
import { generateAndRunCad } from "@/lib/cad-runner";
import { prisma } from "@/lib/db";
import { resolvePortalCustomer } from "@/lib/portal-customer";

export const maxDuration = 120;

export async function POST(req: Request) {
  if (!isCadRuntimeAvailable()) {
    return NextResponse.json(
      { error: getCadUnavailableMessage(), code: "CAD_UNAVAILABLE" },
      { status: 503 }
    );
  }

  try {
    const body = z
      .object({
        description: z.string().min(3).max(8000),
        designId: z.string().optional(),
        saveToDesign: z.boolean().optional(),
      })
      .parse(await req.json());

    const { script, result } = await generateAndRunCad(body.description);

    if (body.saveToDesign && body.designId) {
      const { customer } = await resolvePortalCustomer({ establishGuest: true });
      const design = await prisma.productDesign.findFirst({
        where: { id: body.designId, customerId: customer.id },
      });
      if (design) {
        let config: Record<string, unknown> = {};
        try {
          config = JSON.parse(design.config) as Record<string, unknown>;
        } catch {
          config = {};
        }
        config.cad = {
          script,
          jobId: result.jobId,
          stepUrl: result.stepPublicUrl,
          stlUrl: result.stlPublicUrl,
          generatedAt: new Date().toISOString(),
        };
        await prisma.productDesign.update({
          where: { id: design.id },
          data: { config: JSON.stringify(config) },
        });
      }
    }

    return NextResponse.json({
      ok: true,
      script,
      jobId: result.jobId,
      stepUrl: result.stepPublicUrl,
      stlUrl: result.stlPublicUrl,
      logs: result.stderr || result.stdout,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "CAD generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
