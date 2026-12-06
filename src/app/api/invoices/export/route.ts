import { unstable_rethrow } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import { getInvoices } from "@/shared/lib/services/reports/get-invoices";
import { isPaymentStatusFilter } from "@/shared/lib/types/reports/invoice";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") ?? undefined;
    const status = searchParams.get("status") ?? undefined;
    const fromDate = searchParams.get("from") ?? undefined;
    const toDate = searchParams.get("to") ?? undefined;
    const ps = searchParams.get("paymentStatus");
    const paymentStatus = isPaymentStatusFilter(ps) ? ps : undefined;

    const data = await getInvoices({ page: 1, limit: 9999, search, status, fromDate, toDate, paymentStatus });
    return NextResponse.json(data);
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return NextResponse.json({ success: false, message: "Failed to fetch invoices" }, { status: 500 });
  }
}
