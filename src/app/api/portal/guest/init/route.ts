import { NextResponse } from "next/server";
import { establishGuestCustomer } from "@/lib/portal-customer";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const returnTo = url.searchParams.get("returnTo") || "/portal";

  if (!returnTo.startsWith("/portal")) {
    return NextResponse.redirect(new URL("/portal", req.url));
  }

  await establishGuestCustomer();

  return NextResponse.redirect(new URL(returnTo, req.url));
}
