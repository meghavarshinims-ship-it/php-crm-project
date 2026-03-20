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

export const useProfilePhoneValidator = (
  phoneData: any,
  setPhoneData: any,
  phoneCountryCodeMobile: string,
  phoneCountryCodeWork: string,
  phoneIsoMobile: string,
  phoneIsoWork: string
) => {
  const { t } = useTranslation();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (field: string) => {
    setErrors((prev: any) => ({ ...prev, [field]: "" }));
  };

  const validateAll = (): boolean => {
    let isValid = true;
    const newErrors: Record<string, string> = {};

    // Mobile Phone
    const mobErr = validatePhone(
      t("user_profile.label_mobile"),
      phoneData.mobile_no,
      phoneCountryCodeMobile,
      phoneIsoMobile,
      t,
      true
    );
    if (mobErr) {
      newErrors.mobile_no = mobErr;
      isValid = false;
    }

    // Work Phone
    const wpErr = validatePhone(
      t("user_profile.label_phone"),
      phoneData.work_phone_no,
      phoneCountryCodeWork,
      phoneIsoWork,
      t,
      false
    );
    if (wpErr) {
      newErrors.work_phone_no = wpErr;
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleChange = (field: string, value: string, customLabel?: string) => {
    setPhoneData((prev: any) => ({ ...prev, [field]: value }));

    let error: string | null = null;

    if (field === "mobile_no") {
      error = validatePhone(customLabel || t("user_profile.label_mobile"), value, phoneCountryCodeMobile, phoneIsoMobile, t, true);
    } else if (field === "work_phone_no") {
      error = validatePhone(customLabel || t("user_profile.label_phone"), value, phoneCountryCodeWork, phoneIsoWork, t, false);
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
