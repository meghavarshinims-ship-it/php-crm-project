import React from "react"
import { FormField, FormItem, FormLabel, FormControl } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { AlertCircle, Eye, EyeOff } from "lucide-react"
import { CustomFormMessage } from "./FormMessage"
import type { ControllerRenderProps, FieldError, UseFormReturn } from "react-hook-form"
import { Contact } from "@/types/contact"

interface Props {
  name: keyof Contact
  label: string
  placeholder: string
  type?: string
  rules?: {
    required?: { value: boolean; message: string }
    validate?: Record<string, (value: unknown) => boolean | string>
  }
  form: UseFormReturn<Contact>
  passwordError?: string | null
  onPasswordChange?: (
    e: React.ChangeEvent<HTMLInputElement>,
    field: ControllerRenderProps<Contact, "password">
  ) => void
  onTogglePassword?: () => void
  isPasswordVisible?: boolean
  handleInputTrim?: (val: string) => string
  as?: 'input' | 'textarea'
  className?: string; 
}

export const InputField = ({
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
}: Props) => {
  const isPassword = name === "password"

  return (
    <FormField
      control={form.control}
      name={name}
      rules={{
        ...rules,
        validate: {
          ...(rules.validate || {}),
          notEmpty: (value: string | boolean | string[] | File | null) => {
            if (rules.required && typeof value === "string" && value.trim() === "") {
              return "This field cannot be empty"
            }
            return true
          },
        },
      }}
      render={({ field, fieldState: { error } }) => (
        <FormItem className={`relative ${className}`}>
          <FormLabel className="font-semibold gap-0">
            <span className="text-black">{label.replace("*", "")}</span>
            {label.includes("*") && <span className="text-destructive">*</span>}
          </FormLabel>
          <FormControl>
            <div className="relative">
                {as === "textarea" ? (
                <Textarea
                    placeholder={placeholder}
                    {...field}
                    rows={1}
                    onChange={(e) => {
                    const value = handleInputTrim ? handleInputTrim(e.target.value) : e.target.value
                    field.onChange(value)
                    }}
                    value={
                        typeof field.value === "string" || typeof field.value === "number"
                        ? field.value
                        : ""    
                    }
                    className="resize-none h-12"
                    />
                ) : (
              <Input
                type={isPassword ? (isPasswordVisible ? "text" : "password") : type}
                placeholder={placeholder}
                {...field}
                onKeyDown={(e) => {
                  const isPhone = [
                    "cellPhone",
                    "homePhone",
                    "zipCode",
                    "realtorPhone",
                    "secondaryPhone",
                  ].includes(name)
                  if (isPhone && ["ArrowUp", "ArrowDown", "e", "E", "+", "-", ".", " "].includes(e.key)) {
                    e.preventDefault()
                  }
                }}
                onChange={(e) => {
                  let value = e.target.value
                  if (isPassword && onPasswordChange) {
                    value = value.replace(/\s/g, "")
                    onPasswordChange(
                      { ...e, target: { ...e.target, value } },
                      field as ControllerRenderProps<Contact, "password">
                    )
                  } else {
                    if (handleInputTrim) value = handleInputTrim(value)
                    if (
                      ["cellPhone", "homePhone", "zipCode", "realtorPhone", "secondaryPhone"].includes(name)
                    ) {
                      value = value.replace(/\D/g, "")
                    }
                    field.onChange(value)
                  }
                }}
                maxLength={50}
                minLength={2}
                value={typeof field.value === "string" || typeof field.value === "number" ? field.value : ""}
                className={`w-full ${error ? "border-destructive focus:border-destructive" : ""} ${
                  isPassword ? "pr-10" : ""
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
            <CustomFormMessage error={error as FieldError} />
    )}
        </FormItem>
      )}
    />
  )
}
