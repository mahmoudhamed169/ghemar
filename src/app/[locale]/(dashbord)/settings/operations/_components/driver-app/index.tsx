import { unstable_rethrow } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { serverFetch } from "@/shared/lib/utils/server-fetch";
import { DriverAppSettingsResponse } from "@/shared/lib/types/analytics/analytics";
import DriverAppForm from "./driver-app-form";

export default async function DriverAppSettings() {
  const t = await getTranslations("Settings.driverApp");

  let data: DriverAppSettingsResponse["data"] | null = null;
  try {
    // read on every visit: another admin may have changed it
    data = (await serverFetch<DriverAppSettingsResponse>("/api/admin/settings/driver-app", { cache: "no-store" })).data;
  } catch (error) {
    unstable_rethrow(error);
  }

  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 w-full">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{t("title")}</h2>
      {data ? (
        <DriverAppForm initialData={data} />
      ) : (
        <p className="text-sm text-red-700">{t("loadError")}</p>
      )}
    </section>
  );
}
