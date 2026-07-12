import moment from "moment-jalaali"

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

export function formatDateShort(date: Date | string): string {
  const d = new Date(date)
  return moment(d).format('jYYYY/jMM/jDD')
}

export function formatDateTimeShort(date: Date | string): string {
  const d = new Date(date)
  return moment(d).format('jYYYY/jMM/jDD HH:mm')
}