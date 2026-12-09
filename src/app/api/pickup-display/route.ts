import { NextResponse } from "next/server";
import { getPublicReadyPickupOrders } from "@/server/services/orders/public-tracking.service";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET() {
  try {
    const orders = await getPublicReadyPickupOrders();

    return NextResponse.json(
      {
        success: true,
        orders,
        fetchedAt: new Date().toISOString(),
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("GET /api/pickup-display failed:", error);
    return NextResponse.json(
      { success: false, error: "Unable to load pickup display orders." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
