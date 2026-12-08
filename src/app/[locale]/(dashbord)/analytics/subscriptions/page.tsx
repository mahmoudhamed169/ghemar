import { getTranslations } from "next-intl/server";
import SubscriptionsByArea from "./_components/subscriptions-by-area";

export default async function SubscriptionsByAreaPage() {
  const t = await getTranslations("Analytics.subscriptions");
  return (
    <main className="space-y-4">
      <h1 className="text-2xl lg:text-3xl font-bold">{t("title")}</h1>
      <SubscriptionsByArea />
    </main>
  );
}
