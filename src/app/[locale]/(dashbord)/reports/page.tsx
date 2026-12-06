import { Suspense } from "react";
import StatsRowSkeleton from "@/shared/components/stats/stats-row-skeleton";
import ReportsStates from "./_components/reports-states";
import ReportsFilters from "./_components/reports-filter";
import ReportsTable from "./_components/reports-table";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
    status?: string;
    from?: string;
    to?: string;
    paymentStatus?: string;
  }>;
}

export default async function page({ searchParams }: PageProps) {
  const params = await searchParams;
  const from = params.from || undefined;
  const to = params.to || undefined;

  return (
    <>
      <Suspense key={`${from ?? ""}_${to ?? ""}`} fallback={<StatsRowSkeleton />}>
        <ReportsStates from={from} to={to} />
      </Suspense>
      <ReportsFilters />
      <ReportsTable searchParams={params} />
    </>
  );
}
