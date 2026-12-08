import { getTranslations } from "next-intl/server";
import ScheduleView from "./_components/schedule-view";

export default async function SchedulePage() {
  const t = await getTranslations("Schedule");
  return (
    <main className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-2xl lg:text-3xl font-bold">{t("title")}</h1>
        <p className="text-sm text-gray-500">{t("subtitle")}</p>
      </div>
      <ScheduleView />
    </main>
  );
}
