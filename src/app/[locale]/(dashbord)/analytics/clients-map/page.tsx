import { getTranslations } from "next-intl/server";
import ClientsMap from "./_components/clients-map";

export default async function ClientsMapPage() {
  const t = await getTranslations("Analytics.clientsMap");
  return (
    <main className="space-y-4">
      <h1 className="text-2xl lg:text-3xl font-bold">{t("title")}</h1>
      <ClientsMap />
    </main>
  );
}
