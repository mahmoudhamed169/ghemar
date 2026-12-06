"use client";

import { useTranslations } from "next-intl";
import { Copy, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { whatsappUrl } from "../invoice-modal/invoice-data";

interface PaymentLinkButtonsProps {
  link: string;
  phone?: string;
  /** the WhatsApp message (already holds the link) */
  whatsappText: string;
  /** icons only, for table rows */
  compact?: boolean;
  className?: string;
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// «نسخ الرابط» + «إرسال عبر واتساب»
export default function PaymentLinkButtons({
  link,
  phone,
  whatsappText,
  compact,
  className,
}: PaymentLinkButtonsProps) {
  const t = useTranslations("Reports.deferred");

  const handleCopy = async () => {
    if (await copyText(link)) toast.success(t("copied"));
    else toast.error(t("copyFailed"));
  };

  const copyLabel = compact ? t("copyPaymentLink") : t("copyLink");

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button
        type="button"
        variant="outline"
        size={compact ? "icon" : "default"}
        onClick={handleCopy}
        title={copyLabel}
        aria-label={copyLabel}
        className={cn("gap-1.5", !compact && "flex-1")}
      >
        <Copy size={15} />
        {!compact && copyLabel}
      </Button>
      <Button
        type="button"
        variant="outline"
        size={compact ? "icon" : "default"}
        asChild
        title={t("whatsapp")}
        className={cn(
          "gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800",
          !compact && "flex-1",
        )}
      >
        <a href={whatsappUrl(phone, whatsappText)} target="_blank" rel="noopener noreferrer" aria-label={t("whatsapp")}>
          <MessageCircle size={15} />
          {!compact && t("whatsapp")}
        </a>
      </Button>
    </div>
  );
}
