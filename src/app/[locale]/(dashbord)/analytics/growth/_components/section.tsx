import { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { LoadError } from "../../_components/analytics-filters";

interface SectionQuery {
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => unknown;
}

/** one report of the page, with its own loading and error, so a failing one leaves the rest alone */
export default function Section({
  title,
  note,
  action,
  query,
  hasData,
  children,
}: {
  title: string;
  note?: ReactNode;
  action?: ReactNode;
  query: SectionQuery;
  hasData: boolean;
  children: ReactNode;
}) {
  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5 space-y-4 min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h2 className="text-lg font-bold text-[#000709] flex items-center gap-2">
            {title}
            {query.isFetching && hasData && (
              <Loader2 size={16} className="animate-spin text-[#0C6175]" />
            )}
          </h2>
          {note && <div className="text-xs text-gray-500 max-w-3xl">{note}</div>}
        </div>
        {action}
      </div>
      {query.isError && (
        <LoadError message={query.error?.message} onRetry={() => query.refetch()} />
      )}
      {query.isLoading && <div className="h-40 rounded-xl bg-gray-50 animate-pulse" />}
      {hasData && children}
    </section>
  );
}
