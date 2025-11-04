"use client"

import * as React from "react"
import { ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

export function Breadcrumb({ children, className }: React.HTMLAttributes<HTMLElement>) {
  return <nav className={cn("flex items-center space-x-1 text-sm text-muted-foreground", className)}>{children}</nav>
}

export function BreadcrumbList({ children, className }: React.HTMLAttributes<HTMLElement>) {
  return <ol className={cn("flex items-center gap-1", className)}>{children}</ol>
}

export function BreadcrumbItem({ children, className }: React.HTMLAttributes<HTMLLIElement>) {
  return <li className={cn("flex items-center", className)}>{children}</li>
}

export function BreadcrumbLink({
  href,
  className,
  children,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      href={href}
      className={cn("hover:text-foreground transition-colors", className)}
      {...props}
    >
      {children}
    </a>
  )
}

export function BreadcrumbSeparator({ className }: React.HTMLAttributes<HTMLSpanElement>) {
  return <ChevronRight className={cn("h-4 w-4 text-muted-foreground", className)} />
}

export function BreadcrumbPage({ className, children }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("font-medium text-foreground", className)}>{children}</span>
}
