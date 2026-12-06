"use client";

import { useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { usePackages } from "@/shared/lib/hooks/packages/use-packages";
import {
  ActivationCodePackage,
  ActivationCodeRules,
} from "@/shared/lib/types/bags/activation-code";

/** Form state of the rules: numbers stay text while typing, 0 = unlimited is a checkbox */
export interface RulesForm {
  packageIds: string[];
  maxUses: string;
  maxUsesUnlimited: boolean;
  maxUsesPerUser: string;
  maxUsesPerUserUnlimited: boolean;
}

export const DEFAULT_RULES_FORM: RulesForm = {
  packageIds: [],
  maxUses: "1",
  maxUsesUnlimited: false,
  maxUsesPerUser: "1",
  maxUsesPerUserUnlimited: false,
};

export function rulesToForm(rules: ActivationCodeRules): RulesForm {
  return {
    packageIds: rules.packageIds,
    maxUses: rules.maxUses === 0 ? "1" : String(rules.maxUses),
    maxUsesUnlimited: rules.maxUses === 0,
    maxUsesPerUser: rules.maxUsesPerUser === 0 ? "1" : String(rules.maxUsesPerUser),
    maxUsesPerUserUnlimited: rules.maxUsesPerUser === 0,
  };
}

function parseLimit(value: string, unlimited: boolean): number | null {
  if (unlimited) return 0;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

type T = ReturnType<typeof useTranslations<"Bags.rules">>;

/**
 * Same checks as the server. `usedCount` (editing one code) also forbids a
 * total below the uses already taken. Returns the rules, or an error message.
 */
export function validateRulesForm(
  form: RulesForm,
  t: T,
  usedCount = 0,
): { rules: ActivationCodeRules; error: null } | { rules: null; error: string } {
  if (form.packageIds.length === 0) return { rules: null, error: t("errorPackages") };
  const maxUses = parseLimit(form.maxUses, form.maxUsesUnlimited);
  const maxUsesPerUser = parseLimit(form.maxUsesPerUser, form.maxUsesPerUserUnlimited);
  if (maxUses === null || maxUsesPerUser === null) return { rules: null, error: t("errorMin") };
  if (maxUses > 0 && (maxUsesPerUser === 0 || maxUsesPerUser > maxUses)) {
    return { rules: null, error: t("errorPerUserAboveTotal") };
  }
  if (maxUses > 0 && maxUses < usedCount) {
    return { rules: null, error: t("errorBelowUsed", { count: usedCount }) };
  }
  return { rules: { packageIds: form.packageIds, maxUses, maxUsesPerUser }, error: null };
}

interface CodeRulesFieldsProps {
  value: RulesForm;
  onChange: (next: RulesForm) => void;
  /** packages already on the code, shown even if no longer in the active list */
  knownPackages?: ActivationCodePackage[];
  disabled?: boolean;
}

// Packages (multi-select) + total uses + uses per client
export default function CodeRulesFields({
  value,
  onChange,
  knownPackages = [],
  disabled,
}: CodeRulesFieldsProps) {
  const t = useTranslations("Bags.rules");
  const { data, isLoading } = usePackages();

  const listed = (data?.data ?? []).map((p) => ({ _id: p._id, name: p.name, nameAr: p.nameAr }));
  const packages = [
    ...listed,
    ...knownPackages.filter((k) => !listed.some((p) => p._id === k._id)),
  ];

  const togglePackage = (id: string, checked: boolean) =>
    onChange({
      ...value,
      packageIds: checked
        ? [...value.packageIds, id]
        : value.packageIds.filter((p) => p !== id),
    });

  return (
    <div className="flex flex-col gap-4">
      {/* Packages */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-[12px] sm:text-[13px] font-medium text-muted-foreground">
            {t("packages")}
          </Label>
          {value.packageIds.length > 0 && (
            <span className="text-[11px] text-[#0C6175]">
              {t("selectedCount", { count: value.packageIds.length })}
            </span>
          )}
        </div>
        <div className="max-h-44 overflow-y-auto rounded-xl border border-border/60 bg-muted/30 divide-y divide-border/40">
          {isLoading && packages.length === 0 ? (
            <p className="px-3 py-3 text-xs text-muted-foreground">{t("packagesLoading")}</p>
          ) : packages.length === 0 ? (
            <p className="px-3 py-3 text-xs text-muted-foreground">{t("packagesEmpty")}</p>
          ) : (
            packages.map((pkg) => {
              const checked = value.packageIds.includes(pkg._id);
              return (
                <label
                  key={pkg._id}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 cursor-pointer text-sm transition-colors",
                    checked ? "bg-[#E1F5EE]" : "hover:bg-muted/60",
                    disabled && "pointer-events-none opacity-60",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    disabled={disabled}
                    onCheckedChange={(v) => togglePackage(pkg._id, v === true)}
                  />
                  <span className="flex-1">{pkg.nameAr || pkg.name}</span>
                </label>
              );
            })
          )}
        </div>
        <p className="text-[11px] text-muted-foreground leading-snug">{t("packagesHint")}</p>
      </div>

      <LimitField
        label={t("maxUses")}
        hint={t("maxUsesHint")}
        unlimitedLabel={t("unlimited")}
        value={value.maxUses}
        unlimited={value.maxUsesUnlimited}
        disabled={disabled}
        onValue={(maxUses) => onChange({ ...value, maxUses })}
        onUnlimited={(maxUsesUnlimited) => onChange({ ...value, maxUsesUnlimited })}
      />

      <LimitField
        label={t("maxUsesPerUser")}
        hint={t("maxUsesPerUserHint")}
        unlimitedLabel={t("unlimited")}
        value={value.maxUsesPerUser}
        unlimited={value.maxUsesPerUserUnlimited}
        disabled={disabled}
        onValue={(maxUsesPerUser) => onChange({ ...value, maxUsesPerUser })}
        onUnlimited={(maxUsesPerUserUnlimited) => onChange({ ...value, maxUsesPerUserUnlimited })}
      />
    </div>
  );
}

interface LimitFieldProps {
  label: string;
  hint: string;
  unlimitedLabel: string;
  value: string;
  unlimited: boolean;
  disabled?: boolean;
  onValue: (v: string) => void;
  onUnlimited: (v: boolean) => void;
}

function LimitField({
  label,
  hint,
  unlimitedLabel,
  value,
  unlimited,
  disabled,
  onValue,
  onUnlimited,
}: LimitFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-[12px] sm:text-[13px] font-medium text-muted-foreground">{label}</Label>
      <div className="flex items-center gap-3">
        <Input
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          value={unlimited ? "" : value}
          placeholder={unlimited ? "∞" : undefined}
          disabled={disabled || unlimited}
          onChange={(e) => onValue(e.target.value)}
          className="flex-1 h-10 bg-muted/50 border-border/60 text-sm"
        />
        <label className="flex items-center gap-2 text-sm cursor-pointer whitespace-nowrap">
          <Checkbox
            checked={unlimited}
            disabled={disabled}
            onCheckedChange={(v) => onUnlimited(v === true)}
          />
          {unlimitedLabel}
        </label>
      </div>
      <p className="text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}
