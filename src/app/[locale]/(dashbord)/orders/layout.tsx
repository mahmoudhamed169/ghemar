import React from "react";
import AutoRefresh from "@/shared/components/auto-refresh";
import { revalidateOrders } from "@/shared/lib/actions/orders/revalidate-orders";
import OrdersLiveRefresher from "./_components/orders-live-refresher";
import { getTranslations } from "next-intl/server";
import { CalendarDays } from "lucide-react";
import { Link } from "@/i18n/navigation";

export default async function OrdersLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("Schedule");
  return (
    <main className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl lg:text-3xl font-bold">الطلبات</h1>
        <div className="flex items-center gap-2">
          <Link
            href="/schedule"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-[#0C6175] text-[#0C6175] text-sm font-semibold hover:bg-[#0C6175]/5"
          >
            <CalendarDays className="w-4 h-4" />
            {t("title")}
          </Link>
          <AutoRefresh
            intervalMs={60000}
            action={revalidateOrders}
            showButton
          />
        </div>
      </div>
      <OrdersLiveRefresher />
      {children}
    </main>
  );
}
