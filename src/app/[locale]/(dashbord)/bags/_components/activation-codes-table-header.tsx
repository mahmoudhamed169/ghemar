import { getTranslations } from "next-intl/server";
import { TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function ActivationCodesTableHeader() {
  const t = await getTranslations("Bags.codes");
  return (
    <TableHeader>
      <TableRow className="h-15">
        <TableHead className="text-center font-semibold text-[#6A7282]">الكود</TableHead>
        <TableHead className="text-center font-semibold text-[#6A7282]">الباقة</TableHead>
        <TableHead className="text-center font-semibold text-[#6A7282]">{t("usage")}</TableHead>
        <TableHead className="text-center font-semibold text-[#6A7282]">الحالة</TableHead>
        <TableHead className="text-center font-semibold text-[#6A7282]">بواسطة</TableHead>
        <TableHead className="text-center font-semibold text-[#6A7282]">العميل</TableHead>
        <TableHead className="text-center font-semibold text-[#6A7282]">تاريخ الإنشاء</TableHead>
        <TableHead className="text-center font-semibold text-[#6A7282]">تاريخ الاستخدام</TableHead>
        <TableHead className="text-center font-semibold text-[#6A7282]">الطباعة</TableHead>
        <TableHead className="text-center font-semibold text-[#6A7282]">الإجراءات</TableHead>
      </TableRow>
    </TableHeader>
  );
}
