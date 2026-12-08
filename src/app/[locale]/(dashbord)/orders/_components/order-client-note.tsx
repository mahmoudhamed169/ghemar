"use client";

import { useTranslations } from "next-intl";
import { MessageSquareText } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Order } from "@/shared/lib/types/orders/order";

type NoteSource = Pick<Order, "specialInstructions" | "pickup">;

/** The notes the client wrote on the order, each with what it is about. Empty ones are left out. */
export function getClientNotes(order: NoteSource) {
  const notes = [
    { key: "instructions", text: order.specialInstructions },
    { key: "pickup", text: order.pickup?.notes },
    { key: "address", text: order.pickup?.address?.notes },
  ] as const;
  const seen = new Set<string>();
  return notes.flatMap(({ key, text }) => {
    const value = text?.trim();
    if (!value || seen.has(value)) return [];
    seen.add(value);
    return [{ key, text: value }];
  });
}

/** A chip that tells the admin the client wrote a note; click it to read the note. */
export default function OrderClientNote({ order }: { order: NoteSource }) {
  const t = useTranslations("orders.clientNote");
  const notes = getClientNotes(order);
  if (!notes.length) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 bg-sky-100 text-sky-800 hover:bg-sky-200 text-xs px-2 py-0.5 rounded-full font-bold shrink-0 cursor-pointer transition-colors"
          aria-label={t("open")}
        >
          <MessageSquareText className="w-3.5 h-3.5" />
          {t("badge")}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 max-w-[90vw] text-start" onClick={(e) => e.stopPropagation()}>
        <p className="font-bold text-sm text-[#000709]">{t("title")}</p>
        {notes.map((note) => (
          <div key={note.key} className="rounded-md bg-gray-50 px-2.5 py-2 space-y-0.5">
            <p className="text-xs text-gray-500">{t(`source.${note.key}`)}</p>
            <p className="text-sm text-gray-900 whitespace-pre-wrap wrap-break-word" dir="auto">
              {note.text}
            </p>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
