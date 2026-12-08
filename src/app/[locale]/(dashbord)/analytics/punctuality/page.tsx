import { getTranslations } from "next-intl/server";
import PunctualityTable from "./_components/punctuality-table";

export default async function DriverPunctualityPage() {
  const t = await getTranslations("Analytics.punctuality");
  return (
    <main className="space-y-4">
      <h1 className="text-2xl lg:text-3xl font-bold">{t("title")}</h1>
      <PunctualityTable />
    </main>
  );
}
