import { useRef } from "react";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { AlertCircle } from "lucide-react";
import { useController, useFormContext } from "react-hook-form";
import { usePhoneCountrySyncField } from "./PhoneCountrySync";
import { countryPhoneRules } from "@/features/employees/add/phoneRules";

export type PhoneInputFieldRHFProps = {
  name: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  defaultCountry?: string;
  rules?: any;
  validatorError?: string;
  lastCountry?: string | null;
  setLastCountry?: (country: string | null) => void;
  clearError?: (field: string) => void;
  validatorKey?: string | null;
  onCountryCodeChange?: (dialCode: string) => void;
  onIsoChange?: (iso: string) => void;
  onChangeOverride?: (value: string, data: any) => void;
  onBlurOverride?: (value: string, data: any) => void;
};

export function PhoneInputFieldRHF({
  name,
  label,
  placeholder,
  onCountryCodeChange,
  onIsoChange,
  required = false,
  disabled = false,
  defaultCountry = "in",
  rules = {},
  onChangeOverride,
  onBlurOverride,
  validatorError,
  lastCountry,
  setLastCountry,
  clearError,
  validatorKey,
}: PhoneInputFieldRHFProps) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ control, name, rules: { ...rules } });
  const value = (field.value ?? "") as string;

  const localDialCodeRef = useRef<string>("");
  const localIsoRef = useRef<string>("");

  const syncField = usePhoneCountrySyncField({
    value,
    getLocalDialCode: () => localDialCodeRef.current,
    getLocalIsoCode: () => localIsoRef.current,
    setLocalCountry: ({ dialCode, isoCode }) => {
      if (typeof dialCode === "string") localDialCodeRef.current = dialCode;
      if (typeof isoCode === "string") localIsoRef.current = isoCode;
      if (dialCode) onCountryCodeChange?.(dialCode);
      if (isoCode) onIsoChange?.(isoCode);
    },
    setValue: (nextValue) => field.onChange(nextValue),
    defaultCountry,
  });

  return (
    <div className="relative w-full gap-2">
      <div className="flex items-center pb-1">
        <label className="mb-0.7 text-sm font-medium text-black">{label}</label>
        {(name === "phone_no" || name === "custom_fields.phone_no" || required) && <span className="text-destructive">*</span>}
      </div>

      <div>
        <PhoneInput
          // Keep `country` stable: always prefer the field's selected ISO if known.
          // Only fall back to shared ISO for truly empty fields.
          country={(localIsoRef.current || syncField.getSyncedCountryProp() || defaultCountry).toLowerCase()}
          value={value || ""}
          onChange={(phone: string, data: any) => {
            const newCountry = data?.countryCode;
            const dialCode = data?.dialCode ? String(data.dialCode) : "";
            const isoCode = newCountry ? String(newCountry).toLowerCase() : "";
            if (dialCode) localDialCodeRef.current = dialCode;
            if (isoCode) localIsoRef.current = isoCode;

            const isCountryChanged = newCountry && lastCountry && newCountry !== lastCountry;
            if (isCountryChanged && validatorError && validatorKey) {
              clearError?.(validatorKey);
            }
            if (isoCode) setLastCountry?.(isoCode);

            // Enforce length format using countryPhoneRules
            let newPhone = phone;
            if (data?.countryCode) {
              const lenRules = countryPhoneRules[data.countryCode.toUpperCase()];
              if (lenRules) {
                const maxDigits = Array.isArray(lenRules) ? Math.max(...lenRules) : lenRules;
                const dialCodeLen = data.dialCode ? data.dialCode.length : 0;
                if (phone.length > dialCodeLen + maxDigits) {
                  newPhone = phone.substring(0, dialCodeLen + maxDigits);
                }
              }
            }

            // Single update to avoid focus loss.
            field.onChange(newPhone);

            if (dialCode || isoCode) {
              syncField.onCountryChange({ dialCode, isoCode });
            }
            if (dialCode) onCountryCodeChange?.(dialCode);
            if (isoCode) onIsoChange?.(isoCode);

            onChangeOverride?.(newPhone, data);
          }}
          placeholder={placeholder}
          inputClass={`flex items-center ${disabled ? "opacity-50 !cursor-default" : ""} border border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90 ${fieldState.error || validatorError ? "ring-1 ring-destructive border-red-500 focus-visible:ring-red-500/30 focus-within:ring-4" : "focus-within:ring-2 focus-within:ring-ring/90"}`}
          containerClass="!w-full"
          disabled={disabled}
          onBlur={(_: any, data: any) => {
            field.onBlur();
            onBlurOverride?.(value || "", data);
          }}
        />
      </div>

      {(fieldState.error || validatorError) && (
        <div className="text-destructive absolute bottom-[-20px] flex items-center gap-1 text-[12px]">
          <AlertCircle className="h-4 w-4" />
          <span>{fieldState.error?.message || validatorError}</span>
        </div>
      )}
    </div>
  );
}

