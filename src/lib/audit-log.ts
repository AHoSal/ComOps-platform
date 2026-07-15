interface AuditLogEntry {
  userId: string
  action: string
  resource: string
  resourceId?: string
  details?: string
  ip?: string
  timestamp: string
}

// In-memory audit log (replace with database in production)
const auditLogs: AuditLogEntry[] = []
const MAX_LOGS = 10000

export function logAudit(entry: Omit<AuditLogEntry, 'timestamp'>) {
  const logEntry: AuditLogEntry = {
    ...entry,
    timestamp: new Date().toISOString(),
  }
  
  auditLogs.unshift(logEntry)
  
  // Keep only last MAX_LOGS entries
  if (auditLogs.length > MAX_LOGS) {
    auditLogs.length = MAX_LOGS
  }
  
  // Also console log for development
  if (process.env.NODE_ENV === 'development') {
    console.log(`[AUDIT] ${entry.userId} - ${entry.action} - ${entry.resource}${entry.resourceId ? ` (${entry.resourceId})` : ''}`)
  }
}

export function getAuditLogs(userId?: string, limit: number = 100): AuditLogEntry[] {
  if (userId) {
    return auditLogs.filter(log => log.userId === userId).slice(0, limit)
  }
  return auditLogs.slice(0, limit)
}

export function clearAuditLogs() {
  auditLogs.length = 0
}