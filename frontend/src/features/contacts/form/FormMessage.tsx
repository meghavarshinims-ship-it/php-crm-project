import { AlertCircle } from "lucide-react"
import type { FieldError } from "react-hook-form"

export const CustomFormMessage = ({ error, isFileUpload = false }: { error?: FieldError; isFileUpload?: boolean }) => {
  if (!error) return null
  return (
    <div className={`flex items-center gap-1 text-destructive text-[12px] ${isFileUpload ? 'absolute bottom-[-25px] text-[12px]' : 'absolute bottom-[-23px]'}`}>
      <AlertCircle className="w-4 h-4" />
      <span className="text-capitalize">
        {(error.message ?? "")
          .toLowerCase()
          .replace("first", "First").replace("email", "Email")}
      </span>
    </div>
  )
}
