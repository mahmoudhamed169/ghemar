"use client";
import NavItem from "./nav-item";
import LateOrdersBadge from "./late-orders-badge";
import FollowUpsBadge from "./follow-ups-badge";
import { navItems } from "./nav-items";
import { useIsSuperAdmin } from "@/shared/lib/hooks/use-is-super-admin";
import { useRealtimeNotifications } from "@/shared/providers/components/realtime-notifications-provider";

interface NavListProps {
  onClose?: () => void;
}

export default function NavList({ onClose }: NavListProps) {
  const { unreadCount } = useRealtimeNotifications();
  const isSuperAdmin = useIsSuperAdmin();

  const visibleItems = navItems
    .filter((item) => !item.superAdminOnly || isSuperAdmin)
    .map((item) => ({
      ...item,
      children: item.children?.filter(
        (child) => !child.superAdminOnly || isSuperAdmin,
      ),
    }));

  return (
    <ul className="space-y-0.5 px-3">
      {visibleItems.map((item) => (
        <NavItem
          key={item.href}
          {...item}
          badge={item.href === "/alerts" ? unreadCount : undefined}
          extra={
            item.href === "/orders" ? (
              <LateOrdersBadge onClick={onClose} />
            ) : item.href === "/follow-ups" ? (
              <FollowUpsBadge onClick={onClose} />
            ) : undefined
          }
          onClose={onClose}
        />
      ))}
    </ul>
  );
}