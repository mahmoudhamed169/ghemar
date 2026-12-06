"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, Clock, Loader2, Search, User, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { usePackages } from "@/shared/lib/hooks/packages/use-packages";
import {
  createDeferredInvoice,
  CustomerOption,
  searchCustomersAction,
} from "@/shared/lib/actions/reports/deferred-invoice-actions";
import { deferredWhatsappText } from "../invoice-modal/invoice-data";
import PaymentLinkButtons from "./payment-link-buttons";

interface Created {
  link: string;
  client: CustomerOption;
  packageName: string;
  amount: number;
}

const FIELD = "h-11 bg-[#F5F5F5] border-none";

// Give a client a package now; they pay later through a payment link
export default function AddDeferredInvoiceButton() {
  const t = useTranslations("Reports.deferred");
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  // client search
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CustomerOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [client, setClient] = useState<CustomerOption | null>(null);
  const searchId = useRef(0);

  const [packageId, setPackageId] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);

  const { data: packagesData, isLoading: packagesLoading } = usePackages();
  const packages = packagesData?.data ?? [];
  const pkg = packages.find((p) => p._id === packageId);
  const pkgName = (p?: { name?: string; nameAr?: string }) =>
    (locale === "ar" ? p?.nameAr || p?.name : p?.name || p?.nameAr) ?? "";

  // debounced search by name or phone; only the latest answer is kept
  useEffect(() => {
    if (client) return;
    const term = query.trim();
    const id = ++searchId.current;
    if (term.length < 2) {
      const clear = setTimeout(() => {
        if (id === searchId.current) setResults([]);
      }, 0);
      return () => clearTimeout(clear);
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const found = await searchCustomersAction(term);
        if (id === searchId.current) setResults(found);
      } catch {
        if (id === searchId.current) setResults([]);
      } finally {
        if (id === searchId.current) setSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query, client]);

  const reset = () => {
    setQuery("");
    setResults([]);
    setClient(null);
    setPackageId("");
    setAmount("");
    setDueDate("");
    setNote("");
    setError(null);
    setCreated(null);
  };

  const amountValue = Number(amount);
  const amountValid = amount.trim() !== "" && Number.isFinite(amountValue) && amountValue > 0;
  const canSubmit = !!client && !!pkg && amountValid && !isPending;

  const handleSubmit = () => {
    if (!client || !pkg) return;
    if (!amountValid) {
      setError(t("amountInvalid"));
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const res = await createDeferredInvoice({
          userId: client._id,
          packageId: pkg._id,
          // send the amount only when it differs from the package price
          ...(amountValue !== pkg.price && { amount: amountValue }),
          ...(dueDate && { dueDate }),
          ...(note.trim() && { note: note.trim() }),
        });
        if (!res.success) {
          setError(res.message); // the server's Arabic message, as it is
          return;
        }
        setCreated({
          link: res.data.paymentLink ?? "",
          client,
          packageName: pkgName(pkg),
          amount: res.data.amount ?? amountValue,
        });
        router.refresh();
      } catch {
        setError(t("error"));
        toast.error(t("error"));
      }
    });
  };

  return (
    <>
      <Button
        onClick={() => {
          reset();
          setOpen(true);
        }}
        className="h-11 bg-[#0C6175] hover:bg-[#097188] text-white rounded-xl gap-2"
      >
        <Clock size={16} />
        {t("addButton")}
      </Button>

      <Dialog open={open} onOpenChange={(v) => !isPending && setOpen(v)}>
        <DialogContent
          className="p-0 gap-0 flex flex-col overflow-hidden w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] rounded-2xl"
          dir="rtl"
        >
          <DialogHeader className="px-5 py-4 border-b shrink-0">
            <DialogTitle className="text-right mt-3">
              {created ? t("successTitle") : t("dialogTitle")}
            </DialogTitle>
            {!created && <p className="text-xs text-gray-500 text-right">{t("dialogSubtitle")}</p>}
          </DialogHeader>

          {created ? (
            /* ── success: the link to copy or send ── */
            <div className="flex flex-col gap-4 px-5 py-5">
              <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-3 text-emerald-800">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <p className="text-sm leading-relaxed">{t("successHint")}</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-gray-500">{t("paymentLink")}</Label>
                <Input
                  readOnly
                  value={created.link}
                  dir="ltr"
                  onFocus={(e) => e.currentTarget.select()}
                  className={`${FIELD} font-mono text-xs`}
                />
              </div>

              <PaymentLinkButtons
                link={created.link}
                phone={created.client.phone}
                whatsappText={deferredWhatsappText({
                  name: created.client.name,
                  packageName: created.packageName,
                  amount: created.amount,
                  link: created.link,
                })}
              />

              <Button variant="outline" onClick={() => setOpen(false)} className="h-11 rounded-xl">
                {t("done")}
              </Button>
            </div>
          ) : (
            /* ── form ── */
            <div className="flex-1 overflow-y-auto overscroll-contain flex flex-col gap-4 px-5 py-5">
              {/* Client */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-sm font-medium">{t("client")}</Label>
                {client ? (
                  <div className="flex items-center gap-3 rounded-xl border border-[#0C6175]/30 bg-[#0C6175]/5 px-3 py-2.5">
                    <User className="w-4 h-4 text-[#0C6175] shrink-0" />
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="text-sm font-medium truncate">{client.name || "—"}</span>
                      <span className="text-xs text-gray-500" dir="ltr">{client.phone}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setClient(null);
                        setResults([]);
                      }}
                      className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-500"
                    >
                      <X size={13} />
                      {t("clientChange")}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <div className="relative">
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                      <Input
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t("clientSearch")}
                        className={`${FIELD} pr-9`}
                      />
                    </div>
                    {query.trim().length >= 2 && (
                      <div className="max-h-48 overflow-y-auto rounded-xl border border-gray-200 divide-y divide-gray-100">
                        {searching && results.length === 0 ? (
                          <p className="px-3 py-3 text-xs text-gray-400">{t("clientSearching")}</p>
                        ) : results.length === 0 ? (
                          <p className="px-3 py-3 text-xs text-gray-400">{t("clientNoResults")}</p>
                        ) : (
                          results.map((c) => (
                            <button
                              key={c._id}
                              type="button"
                              onClick={() => setClient(c)}
                              className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-right hover:bg-gray-50"
                            >
                              <span className="text-sm font-medium truncate">{c.name || "—"}</span>
                              <span className="text-xs text-gray-500" dir="ltr">{c.phone}</span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Package */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-sm font-medium">{t("package")}</Label>
                <NativeSelect
                  value={packageId}
                  disabled={packagesLoading}
                  onChange={(e) => {
                    const next = packages.find((p) => p._id === e.target.value);
                    setPackageId(e.target.value);
                    // pre-filled with the package price, still editable
                    setAmount(next ? String(next.price) : "");
                  }}
                  className="w-full bg-[#F5F5F5]"
                >
                  <NativeSelectOption value="">
                    {packagesLoading ? t("packagesLoading") : t("packagePlaceholder")}
                  </NativeSelectOption>
                  {packages.map((p) => (
                    <NativeSelectOption key={p._id} value={p._id}>
                      {pkgName(p)} — {p.price} {t("currency")}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>

              {/* Amount + due date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label className="text-sm font-medium">{t("amount")}</Label>
                  <div className="relative">
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      disabled={!pkg}
                      className={`${FIELD} pl-12`}
                      dir="ltr"
                    />
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                      {t("currency")}
                    </span>
                  </div>
                  <span className="text-[11px] text-gray-400">{t("amountHint")}</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-sm font-medium">
                    {t("dueDate")} <span className="text-gray-400 font-normal">{t("optional")}</span>
                  </Label>
                  <Input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={FIELD}
                  />
                </div>
              </div>

              {/* Note */}
              <div className="flex flex-col gap-1.5">
                <Label className="text-sm font-medium">
                  {t("note")} <span className="text-gray-400 font-normal">{t("optional")}</span>
                </Label>
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t("notePlaceholder")}
                  className="min-h-16 bg-[#F5F5F5] border-none"
                />
              </div>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex gap-3">
                <Button
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                  className="flex-1 h-11 bg-[#0C6175] hover:bg-[#097188] text-white rounded-xl gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {t("submitting")}
                    </>
                  ) : (
                    t("submit")
                  )}
                </Button>
                <Button
                  variant="outline"
                  disabled={isPending}
                  onClick={() => setOpen(false)}
                  className="flex-1 h-11 rounded-xl"
                >
                  {t("cancel")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
