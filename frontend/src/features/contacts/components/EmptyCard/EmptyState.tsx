import { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface EmptyCardStateProps {
  icon?: ReactNode; // for Lucide icons or SVG components
  imageSrc?: string; // for image paths
  title?: string;
  description?: string;
  className?: string;
  primaryButton?: {
    label: string;
    onClick: () => void;
  };
  secondaryButton?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyCardState({
  icon,
  imageSrc,
  title,
  description,
  className,
  primaryButton,
  secondaryButton,
}: EmptyCardStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 rounded-xl bg-white p-6 h-full ${className || ""}`}>
      {/* Render either image or icon */}
      {imageSrc ? (
        <img
          src={imageSrc}
          alt={title}
          className="w-24 h-24 object-contain"
        />
      ) : (
        icon && <div className="w-20 h-20 flex items-center justify-center">{icon}</div>
      )}

      <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
      {description && (
        <p className="text-sm text-gray-500 text-center">{description}</p>
      )}

      <div className="mt-3 flex gap-2">
        {primaryButton && (
          <Button onClick={primaryButton.onClick}>
            {primaryButton.label}
          </Button>
        )}
        {secondaryButton && (
          <Button variant="outline" onClick={secondaryButton.onClick}>
            {secondaryButton.label}
          </Button>
        )}
      </div>
    </div>
  );
}
