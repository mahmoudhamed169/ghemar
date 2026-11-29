import { unstable_rethrow } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import { getOrderById } from "@/shared/lib/services/orders/get-order-by-id";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const data = await getOrderById(id);
    return NextResponse.json(data);
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch order" },
      { status: 500 },
    );
  }
}
