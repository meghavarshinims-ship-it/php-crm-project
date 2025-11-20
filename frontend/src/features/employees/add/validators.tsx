import { useState } from "react";

// -------------------------------------------
// COMMON VALIDATORS
// -------------------------------------------
export const nameRegex = /^[A-Za-z\s'-]+$/;

export const validateNameField = (
  label: string,
  value: string,
  minLength: number
): string | null => {
  if (!value) return null;

  const trimmed = value.trim();
  if (trimmed.length < minLength)
    return `${label} must be at least ${minLength} characters long.`;
  if (trimmed.length > 50)
    return `${label} cannot exceed 50 characters.`;
  if (!nameRegex.test(trimmed))
    return `${label} must contain alphabetic characters only.`;

  return null;
};

// Username validator
const validateUsername = (value?: string): string | null => {
  if (!value) return null;
  const v = value.trim();
  if (v.length < 3) return "Username must be at least 3 characters long.";
  if (v.length > 50) return "Username cannot exceed 50 characters.";
  return null;
};

// Email validator
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const validateEmail = (label: string, value?: string): string | null => {
  if (!value) return null;
  const v = value.trim();

  if (v.length < 3) return `${label} must be at least 3 characters long.`;
  if (v.length > 50) return `${label} cannot exceed 50 characters.`;
  if (!emailRegex.test(v)) return `Please enter a valid ${label.toLowerCase()}.`;

  return null;
};



const stripCountryCode = (value: string, countryCode: string): string => {
  if (!value || !countryCode) return value;
  
  const cleanValue = value.replace(/\D/g, ""); // digits only
  const cleanCountry = countryCode.replace(/\D/g, "");

  // If the number STARTS with the country code, remove it
  if (cleanValue.startsWith(cleanCountry)) {
    return cleanValue.slice(cleanCountry.length);
  }

  return cleanValue;
};

const validatePhone = (
  label: string,
  value?: string,
  countryCode?: string
): string | null => {
  if (!value) return null;

  const digitsWithoutCountry = stripCountryCode(value.trim(), countryCode ?? "");
  console.log(digitsWithoutCountry.length)

  if (digitsWithoutCountry.length > 0  && (digitsWithoutCountry.length < 7 || digitsWithoutCountry.length > 15)) {
    return `Please enter a valid ${label}`;
  }

  return null;
};
// Password validator
const validatePassword = (pwd: string): string | null => {
  if (!pwd.trim()) return null;

  if (/\s/.test(pwd)) return "Spaces are not allowed in password";
  if (pwd.length < 8) return "Password must be at least 8 characters long";
  if (!/[A-Z]/.test(pwd)) return "Include one uppercase letter";
  if (!/[a-z]/.test(pwd)) return "Include one lowercase letter";
  if (!/\d/.test(pwd)) return "Include one number";
  if (!/[!@#$%^&*()_+\-=[\]{};':\"\\|,.<>/?]/.test(pwd))
    return "Include one special character";

  return null;
};

// -------------------------------------------
// MAIN HOOK
// -------------------------------------------
export const useEmployeeFormValidator = (
  formData: any,
  setFormData: any,
  employeeId: any,
  phoneCountryCodeMobile:string,
  phoneCountryCodeWork:string
) => {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const fieldRequiredMessages: Record<string, string> = {
    username: "Username is required",
    password: "Password is required",
    first_name: "First name is required",
    work_email: "Primary email is required",
    mobile_no: "Mobile number is required",
    role_id: "Role is required",
    employee_id: "Employee ID is required",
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

    if (employeeId) {
      requiredFields.push("employee_id");
      requiredFields = requiredFields.filter((f) => f !== "password");
    }

    requiredFields.forEach((field) => {
      if (!formData[field]?.trim()) {
        newErrors[field] = fieldRequiredMessages[field];
        isValid = false;
      }
    });

    // Username
    const uErr = validateUsername(formData.username);
    if (uErr) {
      newErrors.username = uErr;
      isValid = false;
    }

    // First / last name
    const fnErr = validateNameField("First name", formData.first_name, 3);
    if (fnErr) {
      newErrors.first_name = fnErr;
      isValid = false;
    }

    const lnErr = validateNameField("Last name", formData.last_name, 1);
    if (lnErr) {
      newErrors.last_name = lnErr;
      isValid = false;
    }

    // Emails
    const wErr = validateEmail("Primary email", formData.work_email);
    if (wErr) {
      newErrors.work_email = wErr;
      isValid = false;
    }

    const pErr = validateEmail("Secondary email", formData.personal_email);
    if (pErr) {
      newErrors.personal_email = pErr;
      isValid = false;
    }

    if (
      formData.work_email?.trim() &&
      formData.personal_email?.trim() &&
      formData.work_email.trim() === formData.personal_email.trim()
    ) {
      newErrors.work_email =
        "Primary and secondary email must be different.";
      newErrors.personal_email =
        "Primary and secondary email must be different.";
      isValid = false;
    }

    // Phones
    const mobErr = validatePhone("primary number", formData.mobile_no,phoneCountryCodeMobile);
    if (mobErr) {
      newErrors.mobile_no = mobErr;
      isValid = false;
    }



    const wpErr = validatePhone("secondary phone number", formData.work_phone_no,phoneCountryCodeWork);
    if (wpErr) {
      newErrors.work_phone_no = wpErr;
      isValid = false;
    }

    // Password
    if (!employeeId && formData.password) {
      const pwdErr = validatePassword(formData.password);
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
        error = validateUsername(value);
        break;
      case "first_name":
        error = validateNameField("First name", value, 3);
        break;
      case "last_name":
        error = validateNameField("Last name", value, 1);
        break;
      case "work_email":
        error = validateEmail("Primary email", value);
        break;
      case "personal_email":
        error = validateEmail("Secondary email", value);
        break;
      case "mobile_no":
        error = validatePhone("primary number", value,phoneCountryCodeMobile);
        break;
      case "work_phone_no":
      
        error = validatePhone("secondary phone number", value,phoneCountryCodeWork);
        break;
      case "password":
        if (!employeeId) error = validatePassword(value);
        break;
      default:
        break;
    }

    setErrors((prev) => {
      const next = { ...prev };

      // Apply or remove error
      if (error) next[field] = error;
      else delete next[field];

      // ------------------------------------
      // Fix: Duplicate email logic
      // Only remove duplicate email errors,
      // NOT other email errors
      // ------------------------------------
      const w = field === "work_email" ? value : formData.work_email;
      const p = field === "personal_email" ? value : formData.personal_email;

      if (w?.trim() && p?.trim() && w.trim() === p.trim()) {
        next.work_email =
          "Primary and secondary email must be different.";
        next.personal_email =
          "Primary and secondary email must be different.";
      } else {
        if (
          next.work_email ===
          "Primary and secondary email must be different."
        ) {
          delete next.work_email;
        }

        if (
          next.personal_email ===
          "Primary and secondary email must be different."
        ) {
          delete next.personal_email;
        }
      }

      return next;
    });
  };

  return { errors, validateForm, handleChange };
};
