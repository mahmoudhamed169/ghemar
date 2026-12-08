"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { useRealtimeNotifications } from "@/shared/providers/components/realtime-notifications-provider";
import { isLateOrderAlert } from "@/shared/lib/utils/notification-events";
import { DRIVER_LOCATIONS_KEY, LATE_COUNT_KEY } from "@/shared/lib/hooks/tracking/use-tracking";

/**
 * A red toast for each "order is late" alert that arrives over the socket (the
 * server sends one per order). The sound is played by the notifications
 * provider, which honours the admin's mute choice. The late badge and the
 * drivers map are refreshed straight away; the orders page reloads itself
 * (see orders-live-refresher).
 */
export default function LateOrderAlerts() {
  const t = useTranslations("orders.late");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { liveNotifications } = useRealtimeNotifications();
  // alerts already received before this mounted were shown then
  const handledRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (handledRef.current === null) {
      handledRef.current = new Set(liveNotifications.map((item) => item._id));
      return;
    }
    const handled = handledRef.current;
    const fresh = liveNotifications.filter((item) => !handled.has(item._id) && isLateOrderAlert(item));
    liveNotifications.forEach((item) => handled.add(item._id));
    if (!fresh.length) return;

    queryClient.invalidateQueries({ queryKey: LATE_COUNT_KEY });
    queryClient.invalidateQueries({ queryKey: DRIVER_LOCATIONS_KEY });

    for (const alert of fresh) {
      const isArabic = locale === "ar";
      const title = (isArabic ? alert.titleAr || alert.title : alert.title || alert.titleAr) || t("alertTitle");
      const body = isArabic ? alert.bodyAr || alert.body : alert.body || alert.bodyAr;
      const orderId = alert.data?.orderId;
      toast.error(title, {
        id: `late-${alert._id}`,
        description: body,
        duration: 15_000,
        action: orderId
          ? {
              label: t("open"),
              onClick: () => router.push(`/orders?orderId=${encodeURIComponent(orderId)}`),
            }
          : undefined,
      });
    }
  }, [liveNotifications, locale, queryClient, router, t]);

  return null;
}
