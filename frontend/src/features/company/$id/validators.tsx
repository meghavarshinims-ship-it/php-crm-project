import { useState } from "react";
import { useTranslation } from "react-i18next";
import { countryPhoneRules } from "@/features/employees/add/phoneRules";
import { getCountryCallingCode } from "libphonenumber-js";

// Strip country code helper
const stripCountryCode = (value: string, countryCode: string): string => {
  if (!value) return "";

  const cleanValue = value.replace(/\D/g, "");
  if (!countryCode) return cleanValue;

  const cleanCountry = countryCode.replace(/\D/g, "");

  if (cleanCountry && cleanValue.startsWith(cleanCountry)) {
    return cleanValue.slice(cleanCountry.length);
  }

  return cleanValue;
};

// Phone Validation
const validatePhone = (
  label: string,
  value?: string,
  countryCode?: string,
  iso2?: string,
  t?: any,
  isRequired?: boolean
): string | null => {
  // 1. Completely empty
  if (!value || value.trim().length === 0) {
    return isRequired ? t("validation.phoneRequired") : null;
  }

  const cleanValue = value.replace(/\D/g, "");
  if (cleanValue.length === 0) return isRequired ? t("validation.phoneRequired") : null;

  // Use iso2 to get the correct country calling code for more reliable stripping
  // But prefer the passed countryCode if it's already specific (e.g. 4-digit NANP codes)
  let effectiveCountryCode = countryCode;
  if (iso2 && (!effectiveCountryCode || effectiveCountryCode === "1")) {
    try {
      const libCode = getCountryCallingCode(iso2.toUpperCase() as any);
      if (libCode) {
        effectiveCountryCode = libCode;
      }
    } catch (e) {
      // ignore
    }
  }

  const stripped = stripCountryCode(value.trim(), effectiveCountryCode ?? "");
  const digitsWithoutCountry = stripped.replace(/\D/g, "");

  // 2. Contains only dial code (e.g. "+91")
  if (digitsWithoutCountry.length === 0) {
    return isRequired ? t("validation.phoneRequired") : null;
  }

  // 3. Length validation
  const expectedLength = countryPhoneRules[iso2?.toUpperCase() || ""];

  if (expectedLength !== undefined) {
    const lengths = Array.isArray(expectedLength) ? expectedLength : [expectedLength];
    const currentLength = digitsWithoutCountry.length;

    if (!lengths.includes(currentLength)) {
      return t("employee.validation.invalid_phone", {
        label: label.toLowerCase(),
        expectedLength: lengths.join(" or ")
      });
    }
  }

  return null;
};

export const useCompanyPhoneValidator = (
  phoneData: any,
  setPhoneData: any,
  phoneCountryCode: string,
  phoneIso: string
) => {
  const { t } = useTranslation();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (field: string) => {
    setErrors((prev: any) => ({ ...prev, [field]: "" }));
  };

  const validateAll = (): boolean => {
    let isValid = true;
    const newErrors: Record<string, string> = {};

    const phoneErr = validatePhone(
      t("company.form.fields.phone.label"),
      phoneData.phone,
      phoneCountryCode,
      phoneIso,
      t,
      true
    );
    if (phoneErr) {
      newErrors.phone = phoneErr;
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleChange = (field: string, value: string, customLabel?: string) => {
    setPhoneData((prev: any) => ({ ...prev, [field]: value }));

    let error: string | null = null;

    if (field === "phone") {
      error = validatePhone(customLabel || t("company.form.fields.phone.label"), value, phoneCountryCode, phoneIso, t, true);
    }

    setErrors((prev) => {
      const next = { ...prev };
      if (error) next[field] = error;
      else delete next[field];
      return next;
    });
  };

  return { errors, validateAll, handleChange, clearError };
};
