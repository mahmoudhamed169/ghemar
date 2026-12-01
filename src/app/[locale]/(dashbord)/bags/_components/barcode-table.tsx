import { Suspense } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Table } from "@/components/ui/table";
import BarcodeTableHeader from "./barcode-table-header";
import BarcodeTableBody from "./barcode-table-body";
import BarcodeFilter from "./barcode-filter";
import Pagination from "@/shared/components/pagination";
import { BagsParams } from "@/shared/lib/types/bags/bag";
import { getBags } from "@/shared/lib/services/bags/get-bags";

interface SearchParams {
  page?:      string;
  search?:    string;
  status?:    string;
  barcode?:   string;
  from?:      string;
  to?:        string;
  packageId?: string;
  batchId?:   string;
}

interface BarcodeTableProps {
  searchParams: SearchParams;
}

export default async function BarcodeTable({ searchParams }: BarcodeTableProps) {
  const page   = Number(searchParams?.page) || 1;
  const status = searchParams?.status && searchParams.status !== "all"
    ? searchParams.status
    : undefined;

  const params: BagsParams = {
    page,
    limit:     7,
    search:    searchParams?.search    || undefined,
    status,
    barcode:   searchParams?.barcode   || undefined,
    dateFrom:  searchParams?.from      || undefined,
    dateTo:    searchParams?.to        || undefined,
    packageId: searchParams?.packageId || undefined,
    batchId:   searchParams?.batchId   || undefined,
  };

  const { data: bags, pagination } = await getBags(params);

  return (
    <div className="space-y-4">
      <BarcodeFilter />

      {searchParams?.batchId && (
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>عرض باركودات الدفعة</span>
          <span className="font-mono text-[#0C6175]" dir="ltr">{searchParams.batchId}</span>
          <Link
            href="?type=single"
            className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs hover:bg-gray-200"
          >
            <X size={12} />
            عرض الكل
          </Link>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden p-5 space-y-4">
        <div className="overflow-x-auto">
          <Table>
            <BarcodeTableHeader />
            <Suspense fallback={null}>
              <BarcodeTableBody bags={bags} />
            </Suspense>
          </Table>
        </div>

        <Pagination
          currentPage={Number(pagination.page)}
          totalPages={pagination.pages}
        />
      </div>
    </div>
  );
}
