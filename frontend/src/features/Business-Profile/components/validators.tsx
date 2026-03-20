import { useState } from "react";
import { useTranslation } from "react-i18next";
import { countryPhoneRules } from "@/features/employees/add/phoneRules";
import { getCountryCallingCode } from "libphonenumber-js";

// Strip country code helper
const stripCountryCode = (value: string, countryCode: string): string => {
  if (!value || !countryCode) return value;

  const cleanValue = value.replace(/\D/g, "");
  const cleanCountry = countryCode.replace(/\D/g, "");

  if (cleanValue.startsWith(cleanCountry)) {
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
    return isRequired ? t("bussiness_profile.require_phone") : null;
  }

  const cleanValue = value.replace(/\D/g, "");
  if (cleanValue.length === 0) return isRequired ? t("bussiness_profile.require_phone") : null;

  // Use iso2 to get the correct country calling code for more reliable stripping
  let effectiveCountryCode = countryCode;
  // If iso2 is present but countryCode is generic '1', try to keep the more specific countryCode if it exists
  const isSpecificCountryCode = countryCode && countryCode.length > 1;
  if (iso2 && !isSpecificCountryCode) {
    try {
      effectiveCountryCode = getCountryCallingCode(iso2.toUpperCase() as any);
    } catch (e) {
      // ignore
    }
  }

  const stripped = stripCountryCode(value.trim(), effectiveCountryCode ?? "");
  const digitsWithoutCountry = stripped.replace(/\D/g, "");

  // 2. Contains only dial code (e.g. "+91")
  if (digitsWithoutCountry.length === 0) {
    return isRequired ? t("bussiness_profile.require_phone") : null;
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

export const useBusinessPhoneValidator = (
  phoneCountryCode: string,
  workPhoneCountryCode: string,
  phoneIso: string,
  workPhoneIso: string
) => {
  const { t } = useTranslation();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (field: string) => {
    setErrors((prev: any) => ({ ...prev, [field]: "" }));
  };

  const validateAll = (selectedPhone: string, selectedWorkPhone: string): boolean => {
    let isValid = true;
    const newErrors: Record<string, string> = {};

    // Company Phone (Required)
    const phoneErr = validatePhone(
      t("bussiness_profile.label_company_phone"),
      selectedPhone,
      phoneCountryCode,
      phoneIso,
      t,
      true
    );
    if (phoneErr) {
      newErrors.phone = phoneErr;
      isValid = false;
    }

    // Work Phone (Required)
    const wpErr = validatePhone(
      t("bussiness_profile.label_phone_number"),
      selectedWorkPhone,
      workPhoneCountryCode,
      workPhoneIso,
      t,
      true
    );
    if (wpErr) {
      newErrors.work_phone = wpErr;
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleChange = (field: string, value: string, customLabel?: string) => {
    let error: string | null = null;

    if (field === "phone") {
      error = validatePhone(customLabel || t("bussiness_profile.label_company_phone"), value, phoneCountryCode, phoneIso, t, true);
    } else if (field === "work_phone") {
      error = validatePhone(customLabel || t("bussiness_profile.label_phone_number"), value, workPhoneCountryCode, workPhoneIso, t, true);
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
