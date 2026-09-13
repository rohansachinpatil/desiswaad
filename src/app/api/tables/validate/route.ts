import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { realtime } from "@/lib/realtime";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tableParam = searchParams.get("table"); // e.g. "T12" or "12"
    const tokenParam = searchParams.get("token"); // e.g. "ds-qr-t12-7728"

    if (!tableParam && !tokenParam) {
      return NextResponse.json(
        { valid: false, error: "No table or QR token provided." },
        { status: 400 }
      );
    }

    let normalizedTableNum = tableParam ? tableParam.trim().toUpperCase() : "";
    if (normalizedTableNum && !normalizedTableNum.startsWith("T") && !isNaN(Number(normalizedTableNum))) {
      normalizedTableNum = Number(normalizedTableNum) < 10 ? `T0${Number(normalizedTableNum)}` : `T${normalizedTableNum}`;
    }

    const table = await prisma.table.findFirst({
      where: {
        OR: [
          ...(normalizedTableNum ? [{ tableNumber: normalizedTableNum }] : []),
          ...(tokenParam ? [{ qrToken: tokenParam }] : []),
        ],
      },
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            tagline: true,
            address: true,
            currency: true,
            taxRate: true,
          },
        },
        sessions: {
          where: { status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!table) {
      return NextResponse.json(
        {
          valid: false,
          error: "Table could not be identified. Please scan the QR code on your table again.",
        },
        { status: 404 }
      );
    }

    // Retrieve or create an active table session
    let activeSession = table.sessions[0];
    if (!activeSession) {
      const sessionRandom = Math.floor(1000 + Math.random() * 9000);
      activeSession = await prisma.tableSession.create({
        data: {
          tableId: table.id,
          sessionCode: `SESS-${table.tableNumber}-${sessionRandom}`,
          status: "ACTIVE",
          totalAmount: 0,
        },
      });

      // Update table status to ACTIVE
      if (table.status !== "ACTIVE") {
        await prisma.table.update({
          where: { id: table.id },
          data: { status: "ACTIVE" },
        });
        realtime.broadcast("TABLE_UPDATED", {
          tableId: table.id,
          tableNumber: table.tableNumber,
          status: "ACTIVE",
        });
      }
    }

    return NextResponse.json({
      valid: true,
      table: {
        id: table.id,
        tableNumber: table.tableNumber,
        displayName: table.displayName,
        capacity: table.capacity,
        qrToken: table.qrToken,
        status: table.status,
      },
      session: {
        id: activeSession.id,
        sessionCode: activeSession.sessionCode,
        startTime: activeSession.startTime,
        status: activeSession.status,
      },
      restaurant: table.restaurant,
    });
  } catch (error: any) {
    console.error("Table validation error:", error);
    return NextResponse.json(
      { valid: false, error: "Failed to validate table session." },
      { status: 500 }
    );
  }
}
