import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import QuickBookingsView from "./_components/quick-bookings-view";

export default async function QuickBookingsPage() {
  const t = await getTranslations("QuickBookings");
  return (
    <main className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl lg:text-3xl font-bold">{t("title")}</h1>
        <p className="text-sm text-gray-500">{t("subtitle")}</p>
      </header>
      {/* the filters live in the URL (useSearchParams) */}
      <Suspense>
        <QuickBookingsView />
      </Suspense>
    </main>
  );
}
