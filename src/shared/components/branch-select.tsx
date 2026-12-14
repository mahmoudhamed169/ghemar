"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBranches } from "@/shared/lib/hooks/branches/use-branches";

const ALL = "all";

/** for the super admin only: a branch admin is kept to their branch by the server */
export default function BranchSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (branchId: string) => void;
}) {
  const t = useTranslations("Analytics.common");
  const locale = useLocale();
  const { data } = useBranches();

  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-medium text-gray-700">{t("branch")}</span>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
        <SelectTrigger aria-label={t("branch")} className="w-full sm:w-52 !h-11 bg-white">
          <SelectValue placeholder={t("allBranches")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allBranches")}</SelectItem>
          {(data?.data ?? []).map((branch) => (
            <SelectItem key={branch._id} value={branch._id}>
              {locale === "ar" ? branch.nameAr || branch.name : branch.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
