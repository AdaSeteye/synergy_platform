import { NextResponse } from "next/server";
import {
  getCadUnavailableMessage,
  isCadRuntimeAvailable,
} from "@/lib/cad-capabilities";

export const dynamic = "force-dynamic";

export async function GET() {
  const available = isCadRuntimeAvailable();
  return NextResponse.json({
    available,
    message: available ? null : getCadUnavailableMessage(),
  });
}
