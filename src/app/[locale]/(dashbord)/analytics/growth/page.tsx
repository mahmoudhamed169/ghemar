import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import GrowthView from "./_components/growth-view";

export default async function GrowthPage() {
  const t = await getTranslations("Growth");
  return (
    <main className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl lg:text-3xl font-bold">{t("title")}</h1>
        <p className="text-sm text-gray-500">{t("subtitle")}</p>
      </header>
      {/* the filters live in the URL (useSearchParams) */}
      <Suspense>
        <GrowthView />
      </Suspense>
    </main>
  );
}
