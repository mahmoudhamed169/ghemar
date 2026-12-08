import { getTranslations } from "next-intl/server";
import DriversLiveMap from "./_components/drivers-live-map";

export default async function DriverLocationsPage() {
  const t = await getTranslations("Tracking.drivers");

  return (
    <main className="space-y-4">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold">{t("title")}</h1>
        <p className="text-sm text-gray-500 mt-1">{t("subtitle")}</p>
      </div>
      <DriversLiveMap />
    </main>
  );
}
