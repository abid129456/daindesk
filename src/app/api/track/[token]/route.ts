import { NextResponse } from "next/server";
import { getPublicOrderByToken } from "@/server/services/orders/public-tracking.service";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

interface TrackRouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(_request: Request, context: TrackRouteContext) {
  try {
    const { token } = await context.params;
    const decodedToken = decodeURIComponent(token).trim();

    const order = await getPublicOrderByToken(decodedToken);
    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        order,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("GET /api/track/[token] failed:", error);
    return NextResponse.json(
      { success: false, error: "Unable to load order tracking." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
