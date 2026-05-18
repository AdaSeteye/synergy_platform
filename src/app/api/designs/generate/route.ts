import { NextResponse } from "next/server";
import { z } from "zod";
import { generateDesignFromDescription } from "@/lib/design-from-description";

export async function POST(req: Request) {
  try {
    const { description } = z
      .object({ description: z.string().min(3).max(4000) })
      .parse(await req.json());

    const spec = await generateDesignFromDescription(description);
    return NextResponse.json({ spec });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Description must be at least 3 characters" },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Generation failed" }, { status: 500 });
  }
}
