"use client";

import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useLateOrdersCount } from "@/shared/lib/hooks/tracking/use-tracking";

/** red count of late orders next to "Orders"; opens the orders with the late filter */
export default function LateOrdersBadge({ onClick }: { onClick?: () => void }) {
  const t = useTranslations("sidebar");
  const { status } = useSession();
  const { data: count } = useLateOrdersCount(status === "authenticated");

  if (!count) return null;

  return (
    <Link
      href="/orders?late=true"
      onClick={onClick}
      title={t("lateOrdersBadge", { count })}
      aria-label={t("lateOrdersBadge", { count })}
      className="min-w-6 h-6 px-1.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center justify-center tabular-nums ring-2 ring-[#0C6175] transition-colors"
    >
      {count > 99 ? "99+" : count}
    </Link>
  );
}
