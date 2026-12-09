import type { Metadata } from "next";
import { PickupDisplayBoard } from "@/components/pickup/pickup-display-board";
import { getPublicReadyPickupOrders } from "@/server/services/orders/public-tracking.service";
import type { PublicPickupOrder } from "@/types/tracking";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Pickup Display",
  description: "Live public pickup monitor showing ready DineDesk order numbers.",
};

export default async function PickupDisplayPage() {
  let initialOrders: PublicPickupOrder[] = [];
  let initialError = false;

  try {
    initialOrders = await getPublicReadyPickupOrders();
  } catch (error) {
    console.error("Failed to load initial pickup orders:", error);
    initialError = true;
  }

  return (
    <PickupDisplayBoard
      initialOrders={initialOrders}
      initialFetchedAt={new Date().toISOString()}
      initialError={initialError}
    />
  );
}
