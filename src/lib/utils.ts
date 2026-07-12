import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import moment from "moment-jalaali"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string): string {
  const d = new Date(date)
  const christian = d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
  
  const shamsi = moment(d).format('jYYYY/jMM/jDD')
  
  return `${christian} (${shamsi})`
}

export function formatDateTime(date: Date | string): string {
  const d = new Date(date)
  const christian = d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
  
  const shamsi = moment(d).format('jYYYY/jMM/jDD HH:mm')
  
  return `${christian} (${shamsi})`
}

export function parseJsonField(field: string | null): any {
  try {
    return field ? JSON.parse(field) : null
  } catch {
    return null
  }
}