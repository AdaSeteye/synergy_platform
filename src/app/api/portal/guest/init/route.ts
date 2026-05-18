import { NextResponse } from "next/server";
import { establishGuestCustomer } from "@/lib/portal-customer";
import { isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const returnTo = url.searchParams.get("returnTo") || "/portal";

  if (!returnTo.startsWith("/portal")) {
    return NextResponse.redirect(new URL("/portal", req.url));
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.redirect(
      new URL("/setup?reason=database", req.url)
    );
  }

  try {
    await establishGuestCustomer();
    return NextResponse.redirect(new URL(returnTo, req.url));
  } catch (e) {
    console.error("[guest/init]", e);
    return NextResponse.redirect(
      new URL("/setup?reason=database", req.url)
    );
  }
}
