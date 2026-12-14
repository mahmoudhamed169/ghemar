"use client";

import { useMemo, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  defaultsChanged,
  listTemplates,
  NotificationTemplate,
  parseChanges,
  removeTemplate,
  restoreDefaults,
  saveTemplate,
  TemplateChanges,
} from "@/shared/lib/utils/notification-templates";

// The server has nowhere to keep templates yet, so they live in this browser.
// Everything that knows this is in this file: an API would replace it only here.
const STORAGE_KEY = "ghimar-notification-templates";
const CHANGED = "ghimar-notification-templates-changed";

function read() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  // "storage" tells the other tabs only
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

export function useNotificationTemplates() {
  const t = useTranslations("Notifications.templates");
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const changes = useMemo(() => parseChanges(raw), [raw]);
  const templates = useMemo(() => listTemplates(changes), [changes]);

  /** false when the browser refused (private window, storage full) */
  function write(next: TemplateChanges) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      toast.error(t("saveError"));
      return false;
    }
    window.dispatchEvent(new Event(CHANGED));
    return true;
  }

  return {
    templates,
    canRestore: defaultsChanged(changes),
    save(template: NotificationTemplate) {
      if (!write(saveTemplate(parseChanges(read()), template))) return false;
      toast.success(t("saved"));
      return true;
    },
    remove(id: string) {
      const before = parseChanges(read());
      if (!write(removeTemplate(before, id))) return false;
      toast.success(t("removed"), {
        action: { label: t("undo"), onClick: () => write(before) },
      });
      return true;
    },
    restore() {
      if (write(restoreDefaults(parseChanges(read())))) toast.success(t("restored"));
    },
  };
}
