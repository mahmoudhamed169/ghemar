"use client";

import { useTranslations, useLocale } from "next-intl";
import { CustomerDetail } from "@/shared/lib/types/customers";
import { CheckCircle, XCircle } from "lucide-react";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import ClientName from "@/shared/components/client-name";

interface Props {
  customer: CustomerDetail;
}

export default function CustomerDetailsInfo({ customer }: Props) {
  const t = useTranslations("customers.details");
  const locale = useLocale();

  const branchName = customer.branchId
    ? (locale === "ar" ? customer.branchId.nameAr || customer.branchId.name : customer.branchId.name)
    : "—";

  const fields = [
    {
      key: "joinDate",
      value: formatRiyadhDate(customer.createdAt, "en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }) ?? "—",
    },
    {
      key: "clientCode",
      value: customer.clientCode ?? "—",
      dir: "ltr" as const,
    },
    {
      key: "phone",
      value: customer.phone,
      dir: "ltr" as const,
    },
    {
      key: "branch",
      value: branchName,
    },
    {
      key: "city",
      value: customer.cityId?.name ?? "—",
    },
    {
      key: "availableBags",
      value: customer.availableBags,
    },
    {
      key: "currentPoints",
      value: customer.currentPoints,
    },
    {
      key: "profileComplete",
      value: customer.isProfileComplete,
      isBoolean: true,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3" dir="rtl">
      <div className="col-span-2 md:col-span-4 flex flex-col gap-2 bg-[#0069800D] border border-[#0C6175] rounded-lg py-4 px-3">
        <span className="text-[#6A7282] text-sm">{t("name")}</span>
        <ClientName
          client={customer}
          showMissing
          align="start"
          primaryClassName="font-bold text-lg text-[#000709]"
        />
      </div>
      {fields.map((field) => (
        <div
          key={field.key}
          className="flex flex-col gap-2.5 bg-[#0069800D] border border-[#0C6175] rounded-lg py-4 px-3 min-h-[76px]"
        >
          <span className="text-[#6A7282] text-sm">{t(field.key)}</span>
          {field.isBoolean ? (
            <span className="font-bold text-[#000709] flex items-center gap-1">
              {field.value ? (
                <CheckCircle className="w-4 h-4 text-green-500" />
              ) : (
                <XCircle className="w-4 h-4 text-red-400" />
              )}
              {field.value ? t("yes") : t("no")}
            </span>
          ) : (
            <span className="font-bold text-[#000709]" dir={field.dir ?? "rtl"}>
              {String(field.value)}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
