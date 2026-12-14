"use client";

import { useLocale, useTranslations } from "next-intl";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import ClientName from "@/shared/components/client-name";
import Pagination from "@/shared/components/pagination";
import { GrowthClientsResponse } from "@/shared/lib/types/analytics/growth";
import { formatNumber } from "@/shared/lib/utils/format-duration";
import { formatRiyadhDate } from "@/shared/lib/utils/riyadh-time";
import ClientStateBadge from "./client-state-badge";

const COLUMNS = [
  "client",
  "district",
  "state",
  "bags",
  "subscriptions",
  "orders",
  "revenue",
  "registeredAt",
  "firstUsedAt",
  "lastOrder",
  "lastDeliveredAt",
] as const;

export default function ClientsTable({
  result,
  onPageChange,
}: {
  result: Pick<GrowthClientsResponse, "data" | "pagination">;
  onPageChange: (page: number) => void;
}) {
  const t = useTranslations("Growth.clients");
  const tStatus = useTranslations("orders.status");
  const locale = useLocale();
  const { data: clients, pagination } = result;
  const date = (value: string | null) => formatRiyadhDate(value, locale) ?? "—";
  const number = (value: number) => formatNumber(value, locale);

  return (
    <div>
      <Table className="min-w-[1180px]">
        <TableHeader>
          <TableRow className="h-12">
            {COLUMNS.map((column) => (
              <TableHead
                key={column}
                className={`font-semibold text-[#6A7282] ${column === "client" ? "text-start" : "text-center"}`}
              >
                {t(column)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {!clients.length && (
            <TableRow>
              <TableCell colSpan={COLUMNS.length} className="py-10 text-center text-gray-400">
                {t("empty")}
              </TableCell>
            </TableRow>
          )}
          {clients.map((client) => (
            <TableRow key={client.clientId} className="h-16 text-sm">
              <TableCell>
                <Link
                  href={`/customers/${encodeURIComponent(client.clientId)}/orders`}
                  className="font-semibold hover:text-[#0C6175] hover:underline"
                >
                  <ClientName client={client} align="start" className="max-w-52" />
                </Link>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <a href={`tel:${client.phone}`} dir="ltr" className="hover:text-[#0C6175] hover:underline">
                    {client.phone}
                  </a>
                  {client.clientCode && <span dir="ltr" className="text-gray-400">{client.clientCode}</span>}
                </div>
              </TableCell>
              <TableCell className="text-center">{client.district ?? "—"}</TableCell>
              <TableCell className="text-center">
                <ClientStateBadge state={client.state} />
              </TableCell>
              <TableCell className="text-center">
                <span className="font-semibold tabular-nums">{number(client.availableBags)}</span>
                {client.availableBags > 0 && (
                  <p className="text-xs text-gray-500">
                    {t("bagsSplit", { paid: number(client.paidBags), gift: number(client.giftBags) })}
                  </p>
                )}
                {client.expiringBags > 0 && (
                  <p className="text-xs text-amber-700">
                    {t("expiring", { count: number(client.expiringBags), date: date(client.nextExpiryAt) })}
                  </p>
                )}
              </TableCell>
              <TableCell className="text-center tabular-nums">{number(client.subscriptionsCount)}</TableCell>
              <TableCell className="text-center tabular-nums">{number(client.ordersCount)}</TableCell>
              <TableCell className="text-center tabular-nums whitespace-nowrap">
                {t("money", { value: formatNumber(client.revenue, locale, 2) })}
              </TableCell>
              <TableCell className="text-center whitespace-nowrap">{date(client.registeredAt)}</TableCell>
              <TableCell className="text-center whitespace-nowrap">{date(client.firstUsedAt)}</TableCell>
              <TableCell className="text-center whitespace-nowrap">
                {client.lastOrder ? (
                  <>
                    <Link
                      href={`/orders?orderId=${encodeURIComponent(client.lastOrder.orderId)}`}
                      dir="ltr"
                      className="font-semibold text-[#0C6175] hover:underline"
                    >
                      {client.lastOrder.orderNumber}
                    </Link>
                    <p className="text-xs text-gray-500">
                      {tStatus(client.lastOrder.status)} · {date(client.lastOrder.createdAt)}
                    </p>
                  </>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell className="text-center whitespace-nowrap">{date(client.lastDeliveredAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {pagination.pages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.pages}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}
