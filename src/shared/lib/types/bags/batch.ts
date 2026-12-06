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
  /** package batches: every package the codes can be used on */
  packageIds?: { _id: string; name: string; nameAr?: string }[];
  /** package batches: rules of the batch's first code, 0 = unlimited */
  maxUses?: number;
  maxUsesPerUser?: number;
  /** package batches: total uses across the batch */
  useCount?: number;
  /** how many codes of the batch were printed at least once */
  printedCount: number;
  lastPrintedAt?: string | null;
}

export interface BatchCode {
  _id: string;
  code: string;
  isUsed: boolean;
  /** package codes only */
  useCount?: number;
  maxUses?: number;
}

export interface CodeSelection {
  type: CodeKind;
  /** ids or the codes themselves */
  ids?: string[];
  batchId?: string;
}
