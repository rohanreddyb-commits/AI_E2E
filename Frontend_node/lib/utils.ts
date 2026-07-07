import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatStepValue(step: unknown): string {
  if (typeof step === "string") return step
  if (typeof step === "number" || typeof step === "boolean") return String(step)

  if (step && typeof step === "object") {
    const candidate = step as Record<string, unknown>
    const action = typeof candidate.action === "string" ? candidate.action.trim() : ""
    const target = typeof candidate.target === "string" ? candidate.target.trim() : ""
    const value = typeof candidate.value === "string" ? candidate.value.trim() : ""
    const assertion = typeof candidate.assertion === "string" ? candidate.assertion.trim() : ""

    const parts = [action, target, value, assertion].filter(Boolean)
    if (parts.length > 0) return parts.join(" | ")

    try {
      return JSON.stringify(step)
    } catch {
      return "[Unsupported step data]"
    }
  }

  return ""
}
