// import { T } from "node_modules/@faker-js/faker/dist/airline-CLphikKp";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { countryPhoneRules } from "./phoneRules";
import { getCountryCallingCode } from "libphonenumber-js";

// -------------------------------------------
// COMMON VALIDATORS
// -------------------------------------------
export const nameRegex = /^[A-Za-z\s'-]+$/;

// Name Validator with Translation
export const validateNameField = (
  label: string,
  value: string,
  minLength: number,
  t: any
): string | null => {
  if (!value) return null;
  const trimmed = value.trim();

  if (trimmed.length < minLength)
    return t("employee.validation.min_length", { label, min: minLength });

  if (trimmed.length > 50)
    return t("employee.validation.max_length", { label });

  if (!nameRegex.test(trimmed))
    return t("employee.validation.invalid_name", { label });

  return null;
};

// Username validator with Translation
const validateUsername = (value?: string, t?: any): string | null => {
  if (!value) return null;
  const v = value.trim();

  if (v.length < 3)
    return t("employee.validation.min_length", { label: t('common.user_name'), min: 3 });

  if (v.length > 50)
    return t("employee.validation.max_length", { label: t('common.user_name') });

  return null;
};

// Email validator
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const validateEmail = (label: string, value?: string, t?: any): string | null => {
  if (!value) return null;

  const v = value.trim();

  if (v.length < 3)
    return t("employee.validation.min_length", { label, min: 3 });

  if (v.length > 50)
    return t("employee.validation.max_length", { label });

  if (!emailRegex.test(v))
    return t("employee.validation.invalid_email", { label });

  return null;
};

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
    return isRequired ? t("employee.validation.primary_phone_required") : null;
  }

  const cleanValue = value.replace(/\D/g, "");
  if (cleanValue.length === 0) return isRequired ? t("employee.validation.primary_phone_required") : null;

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
    return isRequired ? t("employee.validation.primary_phone_required") : null;
  }

  // 3. Length validation
  const expectedLength = countryPhoneRules[iso2?.toUpperCase() || ""];

  if (expectedLength !== undefined) {
    const lengths = Array.isArray(expectedLength) ? expectedLength : [expectedLength];
    const currentLength = digitsWithoutCountry.length;

    if (!lengths.includes(currentLength)) {
      // For optional fields, if it's failed but very short, check if it's just a dial code
      // although digitsWithoutCountry.length === 0 should have caught it if stripped correctly.
      return t("employee.validation.invalid_phone", {
        label: label.toLowerCase(),
        expectedLength: lengths.join(" or ")
      });
    }
  }

  return null;
};

// Password Validator
const validatePassword = (pwd: string, t: any): string | null => {
  if (!pwd.trim()) return null;

  if (/\s/.test(pwd)) return t("employee.validation.password_no_space");
  if (pwd.length < 8) return t("employee.validation.password_min");
  if (!/[A-Z]/.test(pwd)) return t("employee.validation.password_upper");
  if (!/[a-z]/.test(pwd)) return t("employee.validation.password_lower");
  if (!/\d/.test(pwd)) return t("employee.validation.password_number");
  if (!/[!@#$%^&*()_+\-=[\]{};':\"\\|,.<>/?]/.test(pwd))
    return t("employee.validation.password_special");

  return null;
};

// -------------------------------------------
// MAIN HOOK
// -------------------------------------------
export const useEmployeeFormValidator = (
  formData: any,
  setFormData: any,
  employeeId: any,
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

  // Translated Required Messages
  const fieldRequiredMessages: Record<string, string> = {
    username: t("employee.validation.username_required"),
    password: t("employee.validation.password_required"),
    first_name: t("employee.validation.first_name_required"),
    work_email: t("employee.validation.primary_email_required"),
    mobile_no: t("employee.validation.primary_phone_required"),
    role_id: t("employee.validation.role_required"),
    //employee_id: t("employee.validation.employee_id_required"),
  };

  // -------------------------------------------
  // FULL FORM VALIDATION
  // -------------------------------------------
  const validateForm = (fieldLabels?: Record<string, string>): boolean => {
    let isValid = true;
    const newErrors: Record<string, string> = {};

    let requiredFields = [
      "username",
      "password",
      "first_name",
      "work_email",
      "mobile_no",
      "phone_no",
      "role_id",
    ];

    if (formData.username || employeeId) {
      requiredFields = requiredFields.filter((f) => f !== "password");
    }

    requiredFields.forEach((field) => {
      const val = field.split('.').reduce((o, i) => o?.[i], formData);
      if (Object.keys(formData).includes(field) && !val?.trim()) {
        newErrors[field] = fieldRequiredMessages[field] || t("form.validation.required", { field: fieldLabels?.[field] || field });
        isValid = false;
      }
    });

    // Username
    const uErr = validateUsername(formData.username, t);
    if (uErr) {
      newErrors.username = uErr;
      isValid = false;
    }

    // First / last name
    const fnErr = validateNameField(t("common.first_name"), formData.first_name, 3, t);
    if (fnErr) {
      newErrors.first_name = fnErr;
      isValid = false;
    }

    const lnErr = validateNameField(t("common.last_name"), formData.last_name, 1, t);
    if (lnErr) {
      newErrors.last_name = lnErr;
      isValid = false;
    }

    // Emails
    const wErr = validateEmail(t("common.primary_email"), formData.work_email || formData.email, t);
    if (wErr) {
      newErrors.work_email = wErr;
      newErrors.email = wErr;
      isValid = false;
    }

    const pErr = validateEmail(t("common.secondary_email"), formData.personal_email || formData.business_email, t);
    if (pErr) {
      newErrors.personal_email = pErr;
      newErrors.business_email = pErr;
      isValid = false;
    }

    // Phones
    const mobileField = formData.mobile_no !== undefined ? "mobile_no" : "phone_no";
    const workField = formData.work_phone_no !== undefined ? "work_phone_no" : "home_phone_no";

    if (formData[mobileField] !== undefined) {
      const mobErr = validatePhone(
        fieldLabels?.[mobileField] || t("common.primary_number"),
        formData[mobileField],
        phoneCountryCodeMobile,
        phoneIsoMobile,
        t,
        true
      );
      if (mobErr) {
        newErrors[mobileField] = mobErr;
        isValid = false;
      }
    }

    if (formData[workField] !== undefined) {
      const wpErr = validatePhone(
        fieldLabels?.[workField] || t("common.secondary_phone_number"),
        formData[workField],
        phoneCountryCodeWork,
        phoneIsoWork,
        t,
        false
      );
      if (wpErr) {
        newErrors[workField] = wpErr;
        isValid = false;
      }
    }

    // Password
    if (!employeeId && formData.password) {
      const pwdErr = validatePassword(formData.password, t);
      if (pwdErr) {
        newErrors.password = pwdErr;
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  };

  // -------------------------------------------
  // LIVE VALIDATION
  // -------------------------------------------
  const handleChange = (field: string, value: string, customLabel?: string) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));

    let error: string | null = null;

    switch (field) {
      case "username":
        error = validateUsername(value, t);
        break;
      case "first_name":
        error = validateNameField(customLabel || t("common.first_name"), value, 3, t);
        break;
      case "last_name":
        error = validateNameField(customLabel || t("common.last_name"), value, 1, t);
        break;
      case "work_email":
      case "email":
        error = validateEmail(customLabel || t("common.primary_email"), value, t);
        break;
      case "personal_email":
      case "business_email":
        error = validateEmail(customLabel || t("common.secondary_email"), value, t);
        break;
      case "mobile_no":
      case "phone_no":
      case "phone":
      case "phone_number":
        error = validatePhone(customLabel || t("common.primary_number"), value, phoneCountryCodeMobile, phoneIsoMobile, t, true);
        break;
      case "work_phone_no":
      case "home_phone_no":
      case "office_no":
      case "business_phone":
      case "secondary_no":
      case "secondary_contact_no":
      case "secondaryContactNo":
        error = validatePhone(
          customLabel || t('common.secondary_phone_number'),
          value,
          phoneCountryCodeWork,
          phoneIsoWork,
          t,
          false
        );
        break;
      case "password":
        if (!employeeId) error = validatePassword(value, t);
        break;
    }

    setErrors((prev) => {
      const next = { ...prev };

      if (error) next[field] = error;
      else delete next[field];

      const w = field === "work_email" || field === "email" ? value : (formData.work_email || formData.email);
      const p = field === "personal_email" || field === "business_email" ? value : (formData.personal_email || formData.business_email);

      if (w?.trim() && p?.trim() && w.trim() === p.trim()) {
        if (next.work_email !== undefined) next.work_email = t("employee.validation.email_duplicate");
        if (next.email !== undefined) next.email = t("employee.validation.email_duplicate");
        if (next.personal_email !== undefined) next.personal_email = t("employee.validation.email_duplicate");
        if (next.business_email !== undefined) next.business_email = t("employee.validation.email_duplicate");
      } else {
        if (next.work_email === t("employee.validation.email_duplicate")) delete next.work_email;
        if (next.email === t("employee.validation.email_duplicate")) delete next.email;
        if (next.personal_email === t("employee.validation.email_duplicate")) delete next.personal_email;
        if (next.business_email === t("employee.validation.email_duplicate")) delete next.business_email;
      }

      return next;
    });
  };

  return { errors, validateForm, handleChange, clearError };
};
