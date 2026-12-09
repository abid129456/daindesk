import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$runCommandRaw({ ping: 1 });
    return NextResponse.json({
      success: true,
      service: "dinedesk",
      status: "ok",
      dependencies: { database: "ok" },
      timestamp: new Date().toISOString(),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Health check database ping failed:", error);
    return NextResponse.json(
      {
        success: false,
        service: "dinedesk",
        status: "unavailable",
        dependencies: { database: "unavailable" },
        timestamp: new Date().toISOString(),
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
