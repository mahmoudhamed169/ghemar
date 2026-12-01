export type CodeKind = "single" | "package";

/** One generation run of barcodes (single bags) or activation codes (packages) */
export interface CodeBatch {
  batchId: string;
  type: CodeKind;
  count: number;
  unusedCount: number;
  usedCount: number;
  createdAt: string;
  packageId?: { _id: string; name?: string; nameAr?: string } | null;
  /** how many codes of the batch were printed at least once */
  printedCount: number;
  lastPrintedAt?: string | null;
}

export interface BatchCode {
  _id: string;
  code: string;
  isUsed: boolean;
}

export interface CodeSelection {
  type: CodeKind;
  /** ids or the codes themselves */
  ids?: string[];
  batchId?: string;
}
