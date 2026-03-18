import React from "react"
import { FormField, FormItem, FormLabel, FormControl } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { AlertCircle, Eye, EyeOff } from "lucide-react"
import { CustomFormMessage } from "./FormMessage"
import type { ControllerRenderProps, FieldError, UseFormReturn, Path, FieldValues } from "react-hook-form"
import { useTranslation } from "react-i18next"

interface Props<T extends FieldValues> {
  name: Path<T>
  label: string
  placeholder: string
  type?: string
  rules?: {
    required?: { value: boolean; message: string }
    minLength?: { value: number; message: string }
    maxLength?: { value: number; message: string }
    pattern?: { value: RegExp; message: string }
    validate?: Record<string, (value: unknown) => boolean | string>
  }
  form: UseFormReturn<T>
  passwordError?: string | null
  onPasswordChange?: (
    e: React.ChangeEvent<HTMLInputElement>,
    field: ControllerRenderProps<T, any>
  ) => void
  onTogglePassword?: () => void
  isPasswordVisible?: boolean
  handleInputTrim?: (val: string) => string
  as?: 'input' | 'textarea'
  className?: string;
  disabled?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  validatorError?: string | null;
  clearError?: (field: string) => void;
  validatorKey?: string | null;
}

const formatPhoneNumber = (value: string): string => {
  const cleaned = value.replace(/\D/g, '').slice(0, 10)
  const match = cleaned.match(/^(\d{0,3})(\d{0,3})(\d{0,4})$/)

  if (!match) return value

  let formatted = ''
  if (match[1]) formatted += `(${match[1]}`
  if (match[1]?.length === 3) formatted += ') '
  if (match[2]) formatted += match[2]
  if (match[2]?.length === 3) formatted += '-'
  if (match[3]) formatted += match[3]

  return formatted
}

export const InputField = <T extends FieldValues>({
  name,
  label,
  placeholder,
  type = "text",
  rules = {},
  form,
  passwordError,
  onPasswordChange,
  onTogglePassword,
  isPasswordVisible,
  handleInputTrim,
  as = "input",
  className = "",
  disabled = false,
  showAsterisk = false,
  onKeyDown,
  onBlur,
  validatorError,
  clearError,
  validatorKey,
}: Props<T> & { showAsterisk?: boolean }) => {
  const isPassword = (name as string) === "password"
  const isRequired = showAsterisk || !!rules.required || label.includes("*")

  const isPhoneField = ["cellPhone", "homePhone", "realtorPhone", "secondaryPhone"].includes(name as string)
  const { t } = useTranslation()

  return (
    <FormField
      control={form.control}
      name={name}
      rules={{
        ...rules,
        validate: {
          ...(rules.validate || {}),
          notEmpty: (value: string | number | boolean | string[] | Blob | File | null) => {
            if (rules.required) {
              if (typeof value === "string" && value.trim() === "") {
                return "This field cannot be empty"
              }

              // You can optionally handle other types if needed
              if (Array.isArray(value) && value.length === 0) {
                return "This field cannot be empty"
              }

              if (value === null || value === undefined) {
                return "This field cannot be empty"
              }
            }
            return true
          },
        },
      }}


      render={({ field, fieldState: { error } }) => (
        <FormItem className={`relative ${className}`}>
          <FormLabel className="font-medium gap-0 mb-0">
            <span className="text-black">{label.replace(/\*/g, "").trim()}</span>
            {isRequired && <span className="text-destructive">*</span>}
          </FormLabel>
          <FormControl>
            <div className="relative">
              {as === "textarea" ? (
                <Textarea
                  placeholder={placeholder}
                  {...field}
                  rows={1}
                  maxLength={300}
                  disabled={disabled}
                  onChange={(e) => {
                    const value = handleInputTrim ? handleInputTrim(e.target.value) : e.target.value
                    field.onChange(value)
                  }}
                  value={
                    typeof field.value === "string" || typeof field.value === "number"
                      ? field.value
                      : ""
                  }
                  onBlur={(e) => {
                    field.onBlur();
                    if (onBlur) onBlur(e);
                  }}
                  className={`resize-none h-10 w-full px-3 py-2 text-sm leading-tight ${error ? "border-destructive border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                />
              ) : (
                <Input
                  type={isPassword ? (isPasswordVisible ? "text" : "password") : type}
                  placeholder={placeholder}
                  {...field}
                  onFocus={() => {
                    if (clearError && validatorKey) {
                      clearError(validatorKey)
                    }
                  }}
                  onKeyDown={(e) => {
                    const isPhone = [
                      "cellPhone",
                      "homePhone",
                      "realtorPhone",
                      "secondaryPhone",
                    ].includes(name)
                    if (isPhone && ["ArrowUp", "ArrowDown", "e", "E", "+", "-", ".", " "].includes(e.key)) {
                      e.preventDefault()
                    }
                    if (onKeyDown) onKeyDown(e);
                  }}
                  disabled={disabled}
                  onChange={(e) => {
                    let value = e.target.value;

                    // === LIVE VALIDATION: if more than 50 chars ===
                    if (value.length > 50 && label !== "Address") {
                      form.setError(name, {
                        type: "maxLength",
                        message: t("contact.add_contact_form.validation_reached_50")
                      });
                      return; // Block input
                    } else {
                      // Clear error when user goes back under limit
                      form.clearErrors(name);
                    }

                    if (isPassword && onPasswordChange) {
                      value = value.replace(/\s/g, "");
                      onPasswordChange(
                        { ...e, target: { ...e.target, value } },
                        field as ControllerRenderProps<T, any>
                      );
                      return;
                    }

                    if (handleInputTrim) value = handleInputTrim(value);

                    if (isPhoneField) {
                      const digitsOnly = value.replace(/\D/g, "");
                      if (digitsOnly.length > 10) return;
                      form.setValue(name, digitsOnly as any, { shouldValidate: true });
                      return;
                    }

                    field.onChange(value);
                  }}




                  // maxLength={50}
                  // minLength={2}
                  // value={typeof field.value === "string" || typeof field.value === "number" ? field.value : ""}
                  value={
                    isPhoneField && typeof field.value === "string"
                      ? formatPhoneNumber(field.value) // display formatted
                      : typeof field.value === "string" || typeof field.value === "number"
                        ? field.value
                        : ""
                  }
                  onBlur={(e) => {
                    field.onBlur();
                    if (onBlur) onBlur(e);
                  }}
                  className={`w-full ${error ? "border-destructive focus:border-destructive border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""} ${isPassword ? "pr-10" : ""
                    }`}
                />
              )}
              {isPassword && onTogglePassword && (
                <button
                  type="button"
                  onClick={onTogglePassword}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {isPasswordVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              )}
            </div>
          </FormControl>
          {isPassword && passwordError ? (
            <div className="flex items-center gap-1 text-destructive text-sm absolute bottom-[-23px]">
              <AlertCircle className="w-4 h-4" />
              <span>{passwordError}</span>
            </div>
          ) : (
            // <CustomFormMessage error={error as FieldError} />
            <CustomFormMessage error={(error || (validatorError ? { type: 'manual', message: validatorError } : undefined)) as FieldError} />
          )}
        </FormItem>
      )}
    />
  )
}
