import { NextResponse } from "next/server";
import { getCurrentStaff } from "@/lib/auth-helpers";
import { getKitchenOrders } from "@/server/services/chef/kitchen-orders.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const staff = await getCurrentStaff();
    if (!staff) {
      return NextResponse.json(
        { success: false, error: "Authentication required." },
        { status: 401 }
      );
    }

    if (staff.role !== "CHEF") {
      return NextResponse.json(
        { success: false, error: "CHEF role required." },
        { status: 403 }
      );
    }

    const orders = await getKitchenOrders();
    return NextResponse.json({
      success: true,
      orders,
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("GET /api/chef/orders failed:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load kitchen orders." },
      { status: 500 }
    );
  }
}
