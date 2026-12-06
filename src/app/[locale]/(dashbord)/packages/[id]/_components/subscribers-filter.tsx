"use client";

import { Suspense, useCallback, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

function SubscribersFilterContent() {
  const t = useTranslations("Packages.subscribers");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const status = searchParams.get("status") ?? "all";

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (!value || value === "all") params.delete(key);
        else params.set(key, value);
      });
      params.delete("page");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  const handleSearch = (value: string) => {
    setSearch(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => updateParams({ search: value || null }), 400);
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1 min-w-0">
        <Search
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          size={16}
        />
        <Input
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="w-full h-11 pr-9 bg-white border border-gray-200 rounded-lg shadow-sm text-sm"
        />
      </div>
      <NativeSelect
        value={status}
        onChange={(e) => updateParams({ status: e.target.value })}
        className="w-full sm:w-48 bg-white"
      >
        <NativeSelectOption value="all">{t("statusAll")}</NativeSelectOption>
        <NativeSelectOption value="active">{t("statusActive")}</NativeSelectOption>
        <NativeSelectOption value="expired">{t("statusExpired")}</NativeSelectOption>
      </NativeSelect>
    </div>
  );
}

export default function SubscribersFilter() {
  return (
    <Suspense fallback={null}>
      <SubscribersFilterContent />
    </Suspense>
  );
}
