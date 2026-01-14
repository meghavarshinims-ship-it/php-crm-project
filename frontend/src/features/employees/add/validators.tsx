// import { T } from "node_modules/@faker-js/faker/dist/airline-CLphikKp";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { countryPhoneRules } from "./phoneRules";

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
  t?: any
): string | null => {
  if (!value) return null;

  const digitsWithoutCountry = stripCountryCode(value.trim(), countryCode ?? "");
  const expectedLength = countryPhoneRules[iso2?.toUpperCase() || ""];

  if (digitsWithoutCountry.length > 0 && digitsWithoutCountry.length !== expectedLength) {
    return t("employee.validation.invalid_phone", { label, expectedLength });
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
  phoneIsoMobile:string,
  phoneIsoWork:string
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
  const validateForm = (): boolean => {
    let isValid = true;
    const newErrors: Record<string, string> = {};

    let requiredFields = [
      "username",
      "password",
      "first_name",
      "work_email",
      "mobile_no",
      "role_id",
    ];

    if (formData.username) {
      //requiredFields.push("employee_id");
      requiredFields = requiredFields.filter((f) => f !== "password");
    }

    requiredFields.forEach((field) => {
      if (!formData[field]?.trim()) {
        newErrors[field] = fieldRequiredMessages[field];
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
    const wErr = validateEmail(t("common.primary_email"), formData.work_email, t);
    if (wErr) {
      newErrors.work_email = wErr;
      isValid = false;
    }

    const pErr = validateEmail(t("common.secondary_email"), formData.personal_email, t);
    if (pErr) {
      newErrors.personal_email = pErr;
      isValid = false;
    }

    // Duplicate email check
    if (
      formData.work_email?.trim() &&
      formData.personal_email?.trim() &&
      formData.work_email.trim() === formData.personal_email.trim()
    ) {
      newErrors.work_email = t("employee.validation.email_duplicate");
      newErrors.personal_email = t("employee.validation.email_duplicate");
      isValid = false;
    }

    // Phones
    const mobErr = validatePhone(
      t("common.primary_number"),
      formData.mobile_no,
      phoneCountryCodeMobile,
      phoneIsoMobile,
      t
    );
    if (mobErr) {
      newErrors.mobile_no = mobErr;
      isValid = false;
    }

    const wpErr = validatePhone(
      t("common.secondary_phone_number"),
      formData.work_phone_no,
      phoneCountryCodeWork,
      phoneIsoWork,
      t
    );
    if (wpErr) {
      newErrors.work_phone_no = wpErr;
      isValid = false;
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
  const handleChange = (field: string, value: string) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));

    let error: string | null = null;

    switch (field) {
      case "username":
        error = validateUsername(value, t);
        break;
      case "first_name":
        error = validateNameField(t("common.first_name"), value, 3, t);
        break;
      case "last_name":
        error = validateNameField(t("common.last_name"), value, 1, t);
        break;
      case "work_email":
        error = validateEmail(t("common.primary_email"), value, t);
        break;
      case "personal_email":
        error = validateEmail(t("common.secondary_email"), value, t);
        break;
      case "mobile_no":
        error = validatePhone(t("common.primary_number"), value, phoneCountryCodeMobile, phoneIsoMobile, t);
        break;
      case "work_phone_no":
        error = validatePhone(
          t('common.secondary_phone_number'),
          value,
          phoneCountryCodeWork,
          phoneIsoWork,
          t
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

      const w = field === "work_email" ? value : formData.work_email;
      const p =
        field === "personal_email" ? value : formData.personal_email;

      if (w?.trim() && p?.trim() && w.trim() === p.trim()) {
        next.work_email = t("employee.validation.email_duplicate");
        next.personal_email = t("employee.validation.email_duplicate");
      } else {
        if (next.work_email === t("employee.validation.email_duplicate"))
          delete next.work_email;

        if (next.personal_email === t("employee.validation.email_duplicate"))
          delete next.personal_email;
      }

      return next;
    });
  };

  return { errors, validateForm, handleChange, clearError };
};
