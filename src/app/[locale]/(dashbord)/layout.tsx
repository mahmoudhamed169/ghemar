import Sidebar from "@/shared/components/sidebar/sidebar";
import LateOrderAlerts from "@/shared/components/late-order-alerts";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <LateOrderAlerts />
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 pt-16 lg:pt-6">
        {children}
      </main>
    </div>
  );
}
