"use client";

import { useLocale, useTranslations } from "next-intl";
import { BookmarkPlus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNotificationTemplates } from "@/shared/lib/hooks/notifications/use-notification-templates";
import {
  NotificationTemplate,
  sameText,
  TemplateAudience,
  templatesFor,
  TemplateText,
} from "@/shared/lib/utils/notification-templates";

interface Props {
  /** who is being written to: only the templates that suit them are listed */
  audience: TemplateAudience;
  /** what the form holds now */
  text: TemplateText;
  isComplete: boolean;
  selectedId: string | null;
  onSelect: (template: NotificationTemplate | null) => void;
}

/** ready-made texts that fill the form, and the buttons that keep the form's text as one of them */
export default function NotificationTemplates({
  audience,
  text,
  isComplete,
  selectedId,
  onSelect,
}: Props) {
  const t = useTranslations("Notifications.templates");
  const locale = useLocale();
  const { templates, canRestore, save, remove, restore } = useNotificationTemplates();

  const listed = templatesFor(templates, audience);
  const selected = listed.find(({ id }) => id === selectedId);
  const edited = !!selected && !sameText(selected, text);
  const isAlreadySaved = listed.some((template) => sameText(template, text));

  const trimmed: TemplateText = {
    title: text.title.trim(),
    titleAr: text.titleAr.trim(),
    body: text.body.trim(),
    bodyAr: text.bodyAr.trim(),
  };

  function saveNew() {
    const template = { id: `custom-${Date.now()}`, audience, ...trimmed };
    if (save(template)) onSelect(template);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-[#000709]">{t("title")}</span>
        {canRestore && (
          <button
            type="button"
            onClick={restore}
            className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-[#0C6175]"
          >
            <RotateCcw size={12} />
            {t("restore")}
          </button>
        )}
      </div>

      {listed.length ? (
        <ul className="max-h-44 overflow-y-auto rounded-xl border border-gray-200 divide-y divide-gray-100">
          {listed.map((template) => {
            const isSelected = template.id === selectedId;
            const title = locale === "ar" ? template.titleAr : template.title;
            return (
              <li
                key={template.id}
                className={`flex items-center ${isSelected ? "bg-[#0C6175]/5" : "hover:bg-gray-50"}`}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelect(template)}
                  className="flex-1 min-w-0 px-3 py-2 text-start"
                >
                  <span className={`block truncate text-sm font-semibold ${isSelected ? "text-[#0C6175]" : ""}`}>
                    {title}
                  </span>
                  <span className="block truncate text-xs text-gray-500">
                    {locale === "ar" ? template.bodyAr : template.body}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (remove(template.id) && isSelected) onSelect(null);
                  }}
                  aria-label={t("remove", { title })}
                  title={t("remove", { title })}
                  className="p-3 text-gray-400 hover:text-red-600"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-gray-200 px-3 py-4 text-center text-xs text-gray-500">
          {t("empty")}
        </p>
      )}

      {isComplete && !isAlreadySaved && (
        <div className="flex flex-wrap gap-2">
          {edited && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => save({ ...selected, ...trimmed })}
            >
              <Save size={14} />
              {t("update")}
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={saveNew}>
            <BookmarkPlus size={14} />
            {t("saveNew")}
          </Button>
        </div>
      )}
      <p className="text-xs text-gray-400">{t("hint")}</p>
    </div>
  );
}
