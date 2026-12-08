import { Table } from "@/components/ui/table";
import OrdersTableHeader from "./orders-table-header";
import OrdersTableBody from "./orders-table-body";
import Pagination from "@/shared/components/pagination";
import { Order } from "@/shared/lib/types/orders/order";
import { ScheduleKind } from "@/shared/lib/utils/order-schedule";

interface Props {
  orders: Order[];
  page: number;
  pageSize: number;
  totalPages: number;
  /** pickup stage: split the rows by pickup day; "ready to return" stage: by delivery day */
  groupByDay?: ScheduleKind;
}

export default function OrdersTable({ orders, page, pageSize, totalPages, groupByDay }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden p-5 flex flex-col gap-4">
      <div className="overflow-x-auto">
        <Table className="min-w-[900px]">
          <OrdersTableHeader />
          <OrdersTableBody
            orders={orders}
            offset={(page - 1) * pageSize}
            groupByDay={groupByDay}
          />
        </Table>
      </div>
      <Pagination currentPage={page} totalPages={totalPages} />
    </div>
  );
}
