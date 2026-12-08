import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import RouteViewer from "./_components/route-viewer";

export default async function DriverRoutePage() {
  const t = await getTranslations("Tracking.route");

  return (
    <main className="space-y-4">
      <h1 className="text-2xl lg:text-3xl font-bold">{t("title")}</h1>
      {/* the driver and the day live in the URL (useSearchParams) */}
      <Suspense>
        <RouteViewer />
      </Suspense>
    </main>
  );
}
