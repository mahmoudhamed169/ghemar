import React from "react";
import ReportesHeaderPage from "./_components/reportes-header-page";

// stats and filters live in the page: the stats follow the page's date filter
export default function layout({ children }: { children: React.ReactNode }) {
  return (
    <main className="space-y-6">
      <ReportesHeaderPage />
      {children}
    </main>
  );
}
