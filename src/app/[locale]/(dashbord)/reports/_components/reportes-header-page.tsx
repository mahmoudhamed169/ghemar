import { getTranslations } from "next-intl/server";
import AddDeferredInvoiceButton from "./deferred/add-deferred-invoice-button";

export default async function ReportesHeaderPage() {
  const t = await getTranslations("Reports");

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h1 className="text-2xl sm:text-3xl font-bold">{t("title")}</h1>
      <AddDeferredInvoiceButton />
    </div>
  );
}
