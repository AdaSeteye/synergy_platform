import Link from "next/link";
import { Box } from "lucide-react";
import { orderRequiresDesign } from "@/lib/design";

export function OrderDesignLink({
  orderId,
  items,
  basePath,
}: {
  orderId: string;
  items: { description: string; productId?: string | null }[];
  basePath: "portal" | "admin";
}) {
  if (!orderRequiresDesign(items)) return null;

  return (
    <Link
      href={`/${basePath}/orders/${orderId}/design`}
      className="btn-secondary mt-3 inline-flex text-xs"
    >
      <Box className="h-4 w-4" />
      View 3D design for this order
    </Link>
  );
}
