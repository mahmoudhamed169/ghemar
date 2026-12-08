"use client";
import { Link, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { NavItemType } from "./nav-items";

interface NavItemProps extends NavItemType {
  badge?: number;
  /** shown at the end of the row, outside the link (so it may be a link itself) */
  extra?: ReactNode;
  onClose?: () => void;
}

export default function NavItem({ labelKey, href, icon: Icon, children, badge, extra, onClose }: NavItemProps) {
  const t = useTranslations("sidebar");
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(href + "/");
  const [open, setOpen] = useState(isActive);

  if (children) {
    return (
      <li>
        <button
          onClick={() => setOpen(!open)}
          className={`w-full relative flex items-center gap-3 px-5 py-3.5 rounded-2xl text-base transition-all duration-200 ${
            isActive
              ? "bg-white/15 text-white font-semibold"
              : "text-white/65 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Icon size={18} className={isActive ? "text-[#F5A623]" : "text-white/65"} />
          <span className="flex-1 text-right">{t(labelKey)}</span>
          <ChevronDown
            size={16}
            className={`transition-transform duration-200 ${open ? "rotate-180" : ""} ${
              isActive ? "text-[#F5A623]" : "text-white/65"
            }`}
          />
        </button>
        {open && (
          <ul className="mt-0.5 mr-6 border-r border-white/20 pr-3 space-y-0.5">
            {children.map((child) => {
              const isChildActive =
                pathname === child.href || pathname.startsWith(child.href + "/");
              return (
                <li key={child.href}>
                  <Link
                    href={child.href}
                    onClick={onClose}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                      isChildActive
                        ? "text-[#F5A623] font-semibold"
                        : "text-white/55 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    {isChildActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F5A623]" />
                    )}
                    <span>{t(child.labelKey)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </li>
    );
  }

  return (
    <li className="relative">
      <Link
        href={href}
        onClick={onClose}
        className={`relative flex items-center gap-3 px-5 py-3.5 rounded-2xl text-base transition-all duration-200 ${
          isActive
            ? "bg-white/15 text-white font-semibold"
            : "text-white/65 hover:bg-white/10 hover:text-white"
        }`}
      >
        <Icon size={18} className={isActive ? "text-[#F5A623]" : "text-white/65"} />
        <span className="flex-1">{t(labelKey)}</span>
        {!!badge && (
          <span className="min-w-6 h-6 px-1.5 rounded-full bg-[#F5A623] text-white text-xs font-bold flex items-center justify-center tabular-nums">
            {badge > 99 ? "99+" : badge}
          </span>
        )}
        {/* room for the extra badge, which sits on top of the row */}
        {extra && <span className="w-9 shrink-0" aria-hidden />}
        {isActive && <span className="w-2.5 h-2.5 rounded-full bg-[#F5A623]" />}
      </Link>
      {extra && (
        <span className={`absolute top-1/2 -translate-y-1/2 ${isActive ? "end-11" : "end-5"}`}>
          {extra}
        </span>
      )}
    </li>
  );
}