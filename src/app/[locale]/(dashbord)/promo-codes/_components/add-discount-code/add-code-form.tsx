"use client";

import { useState } from "react";
import { useLocale } from "next-intl";

import AddCodeFields from "./add-code-fields";
import AddCodeActions from "./add-code-actions";
import { City } from "@/shared/lib/types/cities/city";
import { useCreatePromoCode } from "@/shared/lib/hooks/promocode/use-create-promo-code";
import { useCities } from "@/shared/lib/hooks/cities/use-cities";

interface AddCodeFormProps {
  onClose: () => void;
}

interface FormState {
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: string;
  usageLimit: string;
  expiryDate: string;
  applicableCities: string[];
  /** empty = every package */
  applicablePackages: string[];
  maxUsagePerUser: string;
  perUserUnlimited: boolean;
}

const INITIAL_STATE: FormState = {
  code: "",
  discountType: "percentage",
  discountValue: "",
  usageLimit: "",
  expiryDate: "",
  applicableCities: [],
  applicablePackages: [],
  maxUsagePerUser: "1",
  perUserUnlimited: false,
};

const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

export default function AddCodeForm({ onClose }: AddCodeFormProps) {
  const locale = useLocale();
  const [form, setForm] = useState<FormState>(INITIAL_STATE);

  const {
    data: citiesData,
    isLoading: citiesLoading,
    isError: citiesError,
  } = useCities();
  const { mutate: createPromoCode, isPending } = useCreatePromoCode();

  const cities = citiesData?.data ?? [];

  const getCityName = (city: City) =>
    locale === "ar" ? city.nameAr : city.name;

  const handleChange = (field: string, val: string) => {
    setForm((prev) => ({ ...prev, [field]: val }));
  };

  const handleToggleCity = (cityId: string) => {
    setForm((prev) => ({
      ...prev,
      applicableCities: prev.applicableCities.includes(cityId)
        ? prev.applicableCities.filter((id) => id !== cityId)
        : [...prev.applicableCities, cityId],
    }));
  };

  const perUser = Number(form.maxUsagePerUser);
  const perUserValid = form.perUserUnlimited || (Number.isInteger(perUser) && perUser >= 1);

  const isValid = !!(
    form.code.trim() &&
    form.discountValue &&
    form.usageLimit &&
    form.expiryDate &&
    perUserValid
  );

  const handleSave = () => {
    if (!isValid) return;

    createPromoCode(
      {
        code: form.code.trim().toUpperCase(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        expiryDate: new Date(form.expiryDate).toISOString(),
        usageLimit: Number(form.usageLimit),
        applicableCities: form.applicableCities,
        applicablePackages: form.applicablePackages,
        maxUsagePerUser: form.perUserUnlimited ? 0 : perUser,
      },
      {
        onSuccess: () => {
          setForm(INITIAL_STATE);
          onClose();
        },
      },
    );
  };

  const handleCancel = () => {
    setForm(INITIAL_STATE);
    onClose();
  };

  return (
    <div className="flex flex-col gap-6">
      <AddCodeFields
        code={form.code}
        discountType={form.discountType}
        discountValue={form.discountValue}
        usageLimit={form.usageLimit}
        expiryDate={form.expiryDate}
        applicableCities={form.applicableCities}
        cities={cities}
        citiesLoading={citiesLoading}
        citiesError={citiesError}
        getCityName={getCityName}
        onChange={handleChange}
        onToggleCity={handleToggleCity}
        applicablePackages={form.applicablePackages}
        onTogglePackage={(id) =>
          setForm((prev) => ({ ...prev, applicablePackages: toggle(prev.applicablePackages, id) }))
        }
        maxUsagePerUser={form.maxUsagePerUser}
        perUserUnlimited={form.perUserUnlimited}
        onPerUserUnlimited={(perUserUnlimited) => setForm((prev) => ({ ...prev, perUserUnlimited }))}
      />

      <AddCodeActions
        onSave={handleSave}
        onCancel={handleCancel}
        isLoading={isPending}
        isDisabled={!isValid}
      />
    </div>
  );
}
