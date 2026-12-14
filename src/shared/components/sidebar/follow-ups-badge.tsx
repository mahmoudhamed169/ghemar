"use client";

import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useFollowUpsCount } from "@/shared/lib/hooks/follow-ups/use-follow-ups";

/** count of the renewal follow-ups nobody handled yet */
export default function FollowUpsBadge({ onClick }: { onClick?: () => void }) {
  const t = useTranslations("sidebar");
  const { status } = useSession();
  const { data } = useFollowUpsCount({}, status === "authenticated");
  const count = data?.open;

  if (!count) return null;

  return (
    <Link
      href="/follow-ups"
      onClick={onClick}
      title={t("followUpsBadge", { count })}
      aria-label={t("followUpsBadge", { count })}
      className="min-w-6 h-6 px-1.5 rounded-full bg-[#F5A623] hover:bg-amber-400 text-white text-xs font-bold flex items-center justify-center tabular-nums ring-2 ring-[#0C6175] transition-colors"
    >
      {count > 99 ? "99+" : count}
    </Link>
  );
}
