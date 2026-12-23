"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, MessageCircle, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateQuickBooking } from "@/shared/lib/hooks/quick-bookings/use-quick-bookings";
import {
  QUICK_BOOKING_NOTE_MAX,
  QUICK_BOOKING_STATUSES,
  QuickBooking,
  QuickBookingStatus,
} from "@/shared/lib/types/quick-bookings/quick-booking";
import { formatRiyadhDate, formatRiyadhTime } from "@/shared/lib/utils/riyadh-time";
import { sourceLabel } from "./source-label";

const STATUS_STYLES: Record<QuickBookingStatus, string> = {
  new: "border-blue-200 bg-blue-50 text-blue-800",
  contacted: "border-sky-200 bg-sky-50 text-sky-800",
  booked: "border-violet-200 bg-violet-50 text-violet-800",
  paid: "border-emerald-200 bg-emerald-50 text-emerald-800",
  cancelled: "border-gray-200 bg-gray-100 text-gray-700",
};

export default function BookingRow({ booking }: { booking: QuickBooking }) {
  const t = useTranslations("QuickBookings");
  const locale = useLocale();
  const { mutate, isPending } = useUpdateQuickBooking(t("saved"));

  const saved = booking.note ?? "";
  // null = the note is not being edited
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <TableRow>
      <TableCell className="whitespace-nowrap">
        <p dir="ltr" className="font-semibold text-[#0C6175] text-start">
          {booking.reference}
        </p>
        <p className="text-xs text-gray-500">
          {formatRiyadhDate(booking.createdAt, locale)} · {formatRiyadhTime(booking.createdAt, locale)}
        </p>
      </TableCell>

      <TableCell className="font-medium max-w-48 whitespace-normal break-words">{booking.name}</TableCell>

      <TableCell className="whitespace-nowrap">
        <div className="flex items-center gap-2">
          <span dir="ltr">{booking.phone}</span>
          {booking.whatsappPhone && (
            <a
              href={`https://wa.me/${booking.whatsappPhone}`}
              target="_blank"
              rel="noopener noreferrer"
              title={t("table.openWhatsapp")}
              aria-label={t("table.openWhatsapp")}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            >
              <MessageCircle size={16} />
            </a>
          )}
        </div>
      </TableCell>

      <TableCell className="whitespace-nowrap">
        <p>{sourceLabel(booking.source, t)}</p>
        {booking.campaign && (
          <p dir="auto" className="text-xs text-gray-500">
            {booking.campaign}
          </p>
        )}
      </TableCell>

      <TableCell className="whitespace-nowrap">
        {booking.whatsappOpenedAt ? (
          <span
            title={`${formatRiyadhDate(booking.whatsappOpenedAt, locale)} · ${formatRiyadhTime(booking.whatsappOpenedAt, locale)}`}
            className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
          >
            {t("table.whatsappOpened")}
          </span>
        ) : (
          <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600">
            {t("table.whatsappNotOpened")}
          </span>
        )}
      </TableCell>

      <TableCell>
        <div className="flex items-center gap-1.5">
          <select
            value={booking.status}
            disabled={isPending}
            aria-label={t("table.status")}
            onChange={(e) => mutate({ id: booking._id, status: e.target.value as QuickBookingStatus })}
            className={`h-9 rounded-lg border px-2 text-sm font-medium disabled:opacity-60 ${STATUS_STYLES[booking.status]}`}
          >
            {QUICK_BOOKING_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(`statuses.${status}`)}
              </option>
            ))}
          </select>
          {isPending && <Loader2 size={16} className="animate-spin text-[#0C6175]" />}
        </div>
      </TableCell>

      <TableCell className="min-w-56 max-w-72 whitespace-normal">
        {draft === null ? (
          <div className="flex items-center gap-1.5">
            <p className="flex-1 text-sm text-gray-700 whitespace-pre-wrap break-words">
              {saved || <span className="text-gray-400">—</span>}
            </p>
            <button
              type="button"
              onClick={() => setDraft(saved)}
              title={saved ? t("note.edit") : t("note.add")}
              aria-label={saved ? t("note.edit") : t("note.add")}
              className="shrink-0 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-[#0C6175]"
            >
              <NotebookPen size={16} />
            </button>
          </div>
        ) : (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              mutate({ id: booking._id, note: draft.trim() }, { onSuccess: () => setDraft(null) });
            }}
          >
            <Textarea
              autoFocus
              value={draft}
              maxLength={QUICK_BOOKING_NOTE_MAX}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t("note.placeholder")}
              aria-label={t("note.placeholder")}
              className="min-h-16 bg-white text-sm"
            />
            <div className="flex items-center gap-2">
              <Button
                type="submit"
                size="sm"
                disabled={isPending || draft.trim() === saved}
                className="bg-[#0C6175] hover:bg-[#097188]"
              >
                {t("note.save")}
              </Button>
              <Button type="button" size="sm" variant="outline" disabled={isPending} onClick={() => setDraft(null)}>
                {t("note.cancel")}
              </Button>
              <span className="ms-auto text-xs text-gray-400 tabular-nums" dir="ltr">
                {draft.length}/{QUICK_BOOKING_NOTE_MAX}
              </span>
            </div>
          </form>
        )}
      </TableCell>

      <TableCell className="whitespace-nowrap text-sm text-gray-600">
        {booking.handledBy?.name ?? "—"}
        {booking.statusAt && (
          <p className="text-xs text-gray-400">
            {formatRiyadhDate(booking.statusAt, locale)} · {formatRiyadhTime(booking.statusAt, locale)}
          </p>
        )}
      </TableCell>
    </TableRow>
  );
}
