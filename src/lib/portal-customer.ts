import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { getCustomerForUser, getSession } from "@/lib/auth";
import type { Customer } from "@prisma/client";

export const GUEST_COOKIE = "synergy_guest";

export type PortalContext = {
  customer: Customer;
  displayName: string;
  isGuest: boolean;
};

/** Read guest customer from cookie only (safe in Server Components). */
export async function readGuestCustomer(): Promise<PortalContext | null> {
  const jar = await cookies();
  const guestId = jar.get(GUEST_COOKIE)?.value;
  if (!guestId) return null;

  const customer = await prisma.customer.findUnique({ where: { id: guestId } });
  if (!customer) return null;

  return {
    customer,
    displayName: customer.name,
    isGuest: true,
  };
}

/**
 * Create guest customer and set cookie.
 * Only call from Route Handlers or Server Actions — not from RSC pages.
 */
export async function establishGuestCustomer(): Promise<PortalContext> {
  const existing = await readGuestCustomer();
  if (existing) return existing;

  const customer = await prisma.customer.create({
    data: {
      name: "Guest visitor",
      email: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@synergy.local`,
    },
  });

  const jar = await cookies();
  jar.set(GUEST_COOKIE, customer.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  return {
    customer,
    displayName: customer.name,
    isGuest: true,
  };
}

type ResolveOptions = {
  /** When true, creates guest + cookie if missing (API routes only). */
  establishGuest?: boolean;
};

/** Customer record for portal & public APIs — logged-in customer or anonymous guest. */
export async function resolvePortalCustomer(
  options: ResolveOptions = {}
): Promise<PortalContext> {
  const session = await getSession();

  if (session?.role === "CUSTOMER") {
    let customer = await getCustomerForUser(session.id);
    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          userId: session.id,
          name: session.name,
          email: session.email,
          company: null,
        },
      });
    }
    return {
      customer,
      displayName: session.name,
      isGuest: false,
    };
  }

  const guest = await readGuestCustomer();
  if (guest) return guest;

  if (options.establishGuest) {
    if (!isDatabaseConfigured()) {
      throw new Error("DATABASE_URL must be a PostgreSQL connection string.");
    }
    return establishGuestCustomer();
  }

  const jar = await cookies();
  if (jar.get(GUEST_COOKIE)?.value) {
    const pathname =
      (await headers()).get("x-pathname") ?? "/portal";
    redirect(
      `/api/portal/guest/init?returnTo=${encodeURIComponent(pathname)}`
    );
  }

  if (!isDatabaseConfigured()) {
    redirect("/setup?reason=database");
  }

  redirect("/api/portal/guest/init?returnTo=/portal");
}
