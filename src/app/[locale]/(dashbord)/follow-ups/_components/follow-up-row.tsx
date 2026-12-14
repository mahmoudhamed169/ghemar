"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Loader2, MessageCircle, NotebookPen, Phone, RotateCcw, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import ClientName from "@/shared/components/client-name";
import { useUpdateFollowUp } from "@/shared/lib/hooks/follow-ups/use-follow-ups";
import {
  FOLLOW_UP_NOTE_MAX,
  FollowUp,
  FollowUpReason,
  FollowUpStatus,
} from "@/shared/lib/types/follow-ups/follow-up";
import { getClientNames } from "@/shared/lib/utils/client-name";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { formatRiyadhDate, formatRiyadhDateTime } from "@/shared/lib/utils/riyadh-time";

const REASON_STYLES: Record<FollowUpReason, string> = {
  finished: "bg-blue-50 text-blue-700",
  expired: "bg-red-50 text-red-700",
  expiring_soon: "bg-amber-50 text-amber-800",
  last_bag: "bg-violet-50 text-violet-700",
  idle: "bg-gray-100 text-gray-700",
};

const ACTION =
  "h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors disabled:opacity-50";
const PLAIN = `${ACTION} border-gray-200 text-gray-700 hover:bg-gray-50`;

export default function FollowUpRow({ followUp }: { followUp: FollowUp }) {
  const t = useTranslations("FollowUps");
  const locale = useLocale();
  const { mutate, isPending } = useUpdateFollowUp(t("saved"));

  const saved = followUp.note ?? "";
  // null = the note is not being edited
  const [draft, setDraft] = useState<string | null>(null);

  const { client, reason, active } = followUp;
  const date = (value?: string | null) => formatRiyadhDate(value, locale) ?? "—";

  function setStatus(status: FollowUpStatus) {
    // a note typed but not saved yet goes along: the row is about to leave this list
    const note = draft !== null && draft.trim() !== saved ? { note: draft.trim() } : {};
    mutate({ id: followUp._id, status, ...note }, { onSuccess: () => setDraft(null) });
  }

  const details = {
    finished: t("details.finished", { date: date(followUp.referenceAt) }),
    expired: t("details.expired", { date: date(followUp.referenceAt) }),
    expiring_soon: t("details.expiring_soon", {
      count: followUp.expiringBags,
      number: formatNumber(followUp.expiringBags, locale),
      date: date(followUp.referenceAt),
    }),
    last_bag: t("details.last_bag", { date: date(followUp.lastOrderAt) }),
    idle: t("details.idle", {
      count: followUp.availableBags,
      number: formatNumber(followUp.availableBags, locale),
      date: date(followUp.referenceAt),
    }),
  }[reason];

  const names = getClientNames(client);
  const name = locale === "ar" ? (names.nameAr ?? names.nameEn) : (names.nameEn ?? names.nameAr);
  const greeting = name ? t("whatsapp.hello", { name }) : t("whatsapp.helloNoName");
  const message = `${greeting} ${t(`whatsapp.${reason}`)}`;

  return (
    <li className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
      <div className="flex flex-col lg:flex-row gap-3 lg:items-start lg:justify-between">
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] gap-x-6 gap-y-2 flex-1 min-w-0">
          <div className="min-w-0">
            {client ? (
              <>
                <Link
                  href={`/customers/${encodeURIComponent(client._id)}/orders`}
                  className="font-bold hover:text-[#0C6175] hover:underline"
                >
                  <ClientName client={client} align="start" className="max-w-full" />
                </Link>
                <p className="flex flex-wrap gap-x-2 text-sm text-gray-600">
                  <span dir="ltr">{client.phone}</span>
                  {client.clientCode && (
                    <span dir="ltr" className="text-gray-400">
                      {client.clientCode}
                    </span>
                  )}
                </p>
              </>
            ) : (
              <p className="font-bold text-gray-500">{t("deletedClient")}</p>
            )}
          </div>

          <div className="space-y-1 text-sm min-w-0">
            <p className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${REASON_STYLES[reason]}`}>
                {t(`reasons.${reason}`)}
              </span>
              <span className="text-gray-700">{details}</span>
            </p>
            {followUp.lastOrderId && followUp.lastOrderNumber && (
              <p className="text-gray-500">
                {t("lastOrder")}{" "}
                <Link
                  href={`/orders?orderId=${encodeURIComponent(followUp.lastOrderId)}`}
                  dir="ltr"
                  className="font-semibold text-[#0C6175] hover:underline"
                >
                  {followUp.lastOrderNumber}
                </Link>
                {followUp.lastOrderAt && ` · ${date(followUp.lastOrderAt)}`}
              </p>
            )}
            {!active && (
              <p className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    followUp.outcome === "subscribed"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {followUp.outcome ? t(`outcomes.${followUp.outcome}`) : t("statuses.closed")}
                </span>
                <span className="text-gray-500">
                  {t("closedAt", { date: formatRiyadhDateTime(followUp.closedAt, locale) ?? "—" })}
                </span>
              </p>
            )}
            {(followUp.status !== "open" || followUp.handledAt) && (
              <p className="text-xs text-gray-500">
                {[
                  t(`statuses.${followUp.status}`),
                  followUp.handledBy?.name && t("handledBy", { name: followUp.handledBy.name }),
                  formatRiyadhDateTime(followUp.handledAt ?? followUp.contactedAt, locale),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 lg:justify-end">
          {client && (
            <a href={`tel:${client.phone}`} className={PLAIN}>
              <Phone size={16} />
              {t("call")}
            </a>
          )}
          {client?.whatsappPhone && (
            <a
              href={`https://wa.me/${client.whatsappPhone}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${ACTION} border-emerald-200 text-emerald-700 hover:bg-emerald-50`}
            >
              <MessageCircle size={16} />
              {t("whatsappButton")}
            </a>
          )}
          {active && followUp.status !== "contacted" && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => setStatus("contacted")}
              className={`${ACTION} border-[#0C6175] bg-[#0C6175] text-white hover:bg-[#097188]`}
            >
              {isPending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              {t("markContacted")}
            </button>
          )}
          {active && followUp.status !== "not_interested" && (
            <button type="button" disabled={isPending} onClick={() => setStatus("not_interested")} className={PLAIN}>
              <UserX size={16} />
              {t("markNotInterested")}
            </button>
          )}
          {active && followUp.status !== "open" && (
            <button type="button" disabled={isPending} onClick={() => setStatus("open")} className={PLAIN}>
              <RotateCcw size={16} />
              {t("reopen")}
            </button>
          )}
          {active && draft === null && (
            <button type="button" onClick={() => setDraft(saved)} className={PLAIN}>
              <NotebookPen size={16} />
              {saved ? t("note.edit") : t("note.add")}
            </button>
          )}
        </div>
      </div>

      {draft === null && saved && (
        <p className="rounded-lg bg-amber-50/70 px-3 py-2 text-sm text-gray-700 whitespace-pre-wrap break-words">
          {saved}
        </p>
      )}
      {draft !== null && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            mutate({ id: followUp._id, note: draft.trim() }, { onSuccess: () => setDraft(null) });
          }}
        >
          <Textarea
            autoFocus
            value={draft}
            maxLength={FOLLOW_UP_NOTE_MAX}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t("note.placeholder")}
            aria-label={t("note.placeholder")}
            className="min-h-20 bg-white"
          />
          <div className="flex items-center gap-2">
            <Button
              type="submit"
              disabled={isPending || draft.trim() === saved}
              className="bg-[#0C6175] hover:bg-[#097188]"
            >
              {t("note.save")}
            </Button>
            <Button type="button" variant="outline" disabled={isPending} onClick={() => setDraft(null)}>
              {t("note.cancel")}
            </Button>
            <span className="ms-auto text-xs text-gray-400 tabular-nums" dir="ltr">
              {draft.length}/{FOLLOW_UP_NOTE_MAX}
            </span>
          </div>
        </form>
      )}
    </li>
  );
}
