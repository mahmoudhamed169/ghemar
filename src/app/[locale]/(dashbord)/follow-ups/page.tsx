import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import FollowUpsView from "./_components/follow-ups-view";

export default async function FollowUpsPage() {
  const t = await getTranslations("FollowUps");
  return (
    <main className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl lg:text-3xl font-bold">{t("title")}</h1>
        <p className="text-sm text-gray-500">{t("subtitle")}</p>
      </header>
      {/* the filters live in the URL (useSearchParams) */}
      <Suspense>
        <FollowUpsView />
      </Suspense>
    </main>
  );
}
