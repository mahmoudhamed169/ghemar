import BarcodeTable from "./_components/barcode-table";
import ActivationCodesTable from "./_components/activation-codes-table";
import BatchesTable from "./_components/batches-table";

interface PageProps {
  searchParams: Promise<{
    page?:   string;
    search?: string;
    status?: string;
    from?:   string;
    to?:     string;
    type?:   string;
    batchId?: string;
  }>;
}

export default async function BagsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const isPackageType = params.type === "package";

  if (params.type === "batches") return <BatchesTable />;

  return isPackageType ? (
    <ActivationCodesTable searchParams={params} />
  ) : (
    <BarcodeTable searchParams={params} />
  );
}
