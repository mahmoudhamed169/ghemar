"use client";

import { Suspense, useCallback } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function BounesFilterInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const search = searchParams.get("search") ?? "";
  const minPoints = searchParams.get("minPoints") ?? "";
  const maxPoints = searchParams.get("maxPoints") ?? "";

  const updateParams = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      });
      router.replace(`${pathname}?${params.toString()}`);
    },
    [searchParams, pathname, router],
  );

  const hasFilters = search || minPoints || maxPoints;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center w-full">
      <div className="relative flex-1">
        <Search
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          size={18}
        />
        <Input
          placeholder="ابحث"
          value={search}
          onChange={(e) => updateParams({ search: e.target.value })}
          className="w-full bg-white h-12 sm:h-[55px] rounded-xl pr-10 text-right border border-gray-200 shadow-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
        <p className="text-[#000709] font-medium text-base whitespace-nowrap">
          فلتر حسب النقاط
        </p>
        <Input
          type="number"
          placeholder="من"
          value={minPoints}
          onChange={(e) => updateParams({ minPoints: e.target.value })}
          className="w-20 h-12 sm:h-[55px] bg-white rounded-xl text-center border border-gray-200 shadow-sm"
        />
        <span className="text-gray-400 text-sm">الى</span>
        <Input
          type="number"
          placeholder="الى"
          value={maxPoints}
          onChange={(e) => updateParams({ maxPoints: e.target.value })}
          className="w-20 h-12 sm:h-[55px] bg-white rounded-xl text-center border border-gray-200 shadow-sm"
        />
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.replace(pathname)}
            className="text-red-500 hover:text-red-600 hover:bg-red-50 gap-1 px-3 h-12 sm:h-[55px] rounded-xl"
          >
            <X size={15} />
            مسح
          </Button>
        )}
      </div>
    </div>
  );
}

export default function BounesFilter() {
  return (
    <Suspense fallback={null}>
      <BounesFilterInner />
    </Suspense>
  );
}
