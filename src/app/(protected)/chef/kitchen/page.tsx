import { KitchenBoard } from "@/components/chef/kitchen-board";
import { requireChef } from "@/lib/auth-helpers";
import { getKitchenOrders } from "@/server/services/chef/kitchen-orders.service";
import type { KitchenOrderCard } from "@/types/chef";

export const dynamic = "force-dynamic";

export default async function ChefKitchenPage() {
  const chef = await requireChef();

  let initialOrders: KitchenOrderCard[] = [];
  let initialError = false;

  try {
    initialOrders = await getKitchenOrders();
  } catch (error) {
    console.error("Failed to load initial KDS orders:", error);
    initialError = true;
  }

  return (
    <KitchenBoard
      chefName={chef.name}
      initialOrders={initialOrders}
      initialError={initialError}
    />
  );
}
