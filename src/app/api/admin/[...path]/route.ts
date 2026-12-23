import { getServerSession } from "next-auth";
import { unstable_rethrow } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/auth";
import { apiFetch } from "@/shared/lib/utils/api-fetch";

// Pass-through to the backend's /api/admin for the screens that read live data
// from the browser (maps, polling, analytics). The admin's token stays on the
// server; the backend checks it and scopes the data to the admin's branch.
// Only the endpoints below go through — everything else keeps its own route.
const ALLOWED: Record<"GET" | "PUT", RegExp[]> = {
  GET: [
    /^drivers\/locations$/,
    /^drivers\/[a-f\d]{24}\/route$/i,
    /^orders\/late-count$/,
    // the schedule page; the plain list is its fallback while the server has no /orders/schedule
    /^orders\/schedule$/,
    /^orders$/,
    /^orders\/[a-f\d]{24}\/route$/i,
    /^settings\/driver-app$/,
    /^analytics\/(client-locations|subscriptions-by-area|driver-punctuality)$/,
    /^analytics\/(subscribers-summary|clients|new-clients|growth|growth\/daily|renewals|districts)$/,
    /^follow-ups(\/(count|stats))?$/,
    /^quick-bookings(\/report)?$/,
    /^settings\/quick-booking$/,
  ],
  PUT: [
    /^settings\/driver-app$/,
    /^follow-ups\/[a-f\d]{24}$/i,
    /^quick-bookings\/[a-f\d]{24}$/i,
    /^settings\/quick-booking$/,
  ],
};

type Context = { params: Promise<{ path: string[] }> };

async function forward(req: NextRequest, context: Context, method: "GET" | "PUT") {
  const { path } = await context.params;
  const joined = path.join("/");
  if (!ALLOWED[method].some((pattern) => pattern.test(joined))) {
    return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  }

  try {
    const session = await getServerSession(authOptions);
    const url = new URL(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/${joined}`);
    req.nextUrl.searchParams.forEach((value, key) => url.searchParams.set(key, value));

    const res = await apiFetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.accessToken}`,
      },
      body: method === "PUT" ? await req.text() : undefined,
      cache: "no-store",
    });

    // the backend's own status and message reach the screen (e.g. a 400 on save)
    const body = await res.text();
    return new NextResponse(body, {
      status: res.status,
      headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
    });
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return NextResponse.json(
      { success: false, message: "Failed to reach the server" },
      { status: 502 },
    );
  }
}

export function GET(req: NextRequest, context: Context) {
  return forward(req, context, "GET");
}

export function PUT(req: NextRequest, context: Context) {
  return forward(req, context, "PUT");
}
