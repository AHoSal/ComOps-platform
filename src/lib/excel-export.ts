import * as XLSX from 'xlsx'
import moment from 'moment-jalaali'

interface ReportData {
  dailyStats?: {
    callsCompleted: number
    followUpsCompleted: number
    newContacts: number
    tasksCompleted: number
    totalCommunications: number
  }
  weeklyStats?: {
    totalCommunications: number
    pendingActions: number
    newRelationships: number
    followUpCompletionRate: number
  }
  monthlyStats?: {
    totalCommunications: number
    completedFollowUps: number
    newContacts: number
    topCommunicationType: string
    averageCommunicationsPerDay: number
    followUpCompletionRate: number
  }
  topContacts?: {
    name: string
    communications: number
    lastContact: string
  }[]
}

interface Communication {
  id: string
  type: string
  summary: string
  importantInfo: string | null
  agreements: string | null
  outcomes: string | null
  nextSteps: string | null
  createdAt: string
  contact: {
    name: string
    company: string | null
    phoneNumber: string | null
    email: string | null
  }
}

export function exportToExcel(
  data: ReportData,
  type: string,
  period: string
) {
  const wb = XLSX.utils.book_new()

  if (type === "DAILY" && data.dailyStats) {
    const dailyData = [
      ["Metric", "Value"],
      ["Calls Completed", data.dailyStats.callsCompleted],
      ["Follow-ups Completed", data.dailyStats.followUpsCompleted],
      ["New Contacts", data.dailyStats.newContacts],
      ["Tasks Completed", data.dailyStats.tasksCompleted],
      ["Total Communications", data.dailyStats.totalCommunications],
    ]
    const ws = XLSX.utils.aoa_to_sheet(dailyData)
    ws['!cols'] = [{ wch: 25 }, { wch: 15 }]
    XLSX.utils.book_append_sheet(wb, ws, "Daily Report")
  } else if (type === "WEEKLY" && data.weeklyStats) {
    const weeklyData = [
      ["Metric", "Value"],
      ["Total Communications", data.weeklyStats.totalCommunications],
      ["Pending Actions", data.weeklyStats.pendingActions],
      ["New Relationships", data.weeklyStats.newRelationships],
      ["Follow-up Completion Rate", `${data.weeklyStats.followUpCompletionRate}%`],
    ]
    const ws = XLSX.utils.aoa_to_sheet(weeklyData)
    ws['!cols'] = [{ wch: 30 }, { wch: 15 }]
    XLSX.utils.book_append_sheet(wb, ws, "Weekly Stats")

    if (data.topContacts && data.topContacts.length > 0) {
      const contactsData = [
        ["Contact Name", "Communications", "Last Contact"],
        ...data.topContacts.map(c => [c.name, c.communications, c.lastContact]),
      ]
      const ws2 = XLSX.utils.aoa_to_sheet(contactsData)
      ws2['!cols'] = [{ wch: 25 }, { wch: 18 }, { wch: 20 }]
      XLSX.utils.book_append_sheet(wb, ws2, "Top Contacts")
    }
  } else if (type === "MONTHLY" && data.monthlyStats) {
    const monthlyData = [
      ["Metric", "Value"],
      ["Total Communications", data.monthlyStats.totalCommunications],
      ["Completed Follow-ups", data.monthlyStats.completedFollowUps],
      ["New Contacts", data.monthlyStats.newContacts],
      ["Top Communication Type", data.monthlyStats.topCommunicationType],
      ["Average Communications/Day", data.monthlyStats.averageCommunicationsPerDay],
      ["Follow-up Completion Rate", `${data.monthlyStats.followUpCompletionRate}%`],
    ]
    const ws = XLSX.utils.aoa_to_sheet(monthlyData)
    ws['!cols'] = [{ wch: 30 }, { wch: 15 }]
    XLSX.utils.book_append_sheet(wb, ws, "Monthly Stats")

    if (data.topContacts && data.topContacts.length > 0) {
      const contactsData = [
        ["Contact Name", "Communications", "Last Contact"],
        ...data.topContacts.map(c => [c.name, c.communications, c.lastContact]),
      ]
      const ws2 = XLSX.utils.aoa_to_sheet(contactsData)
      ws2['!cols'] = [{ wch: 25 }, { wch: 18 }, { wch: 20 }]
      XLSX.utils.book_append_sheet(wb, ws2, "Top Contacts")
    }
  }

  const fileName = `${type.toLowerCase()}_report_${period.replace(/[/\\?%*:|"<>]/g, '_')}.xlsx`
  XLSX.writeFile(wb, fileName)
}

export function exportMonthlyCommunicationsToExcel(
  communications: Communication[],
  month: string,
  year: number,
  isJalaali: boolean = false
) {
  const wb = XLSX.utils.book_new()
  
  const monthLabel = isJalaali 
    ? `${month} ${year} (Jalaali)` 
    : `${month} ${year}`

  // Persian Jalaali day names
  const persianDayNames = [
    "شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", 
    "چهارشنبه", "پنجشنبه", "جمعه"
  ]

  // Group communications by Jalaali date
  const groupedByDate: Record<string, Communication[]> = {}
  
  communications.forEach(comm => {
    const d = new Date(comm.createdAt)
    const jalaaliDate = moment(d).format('jYYYY/jMM/jDD')
    if (!groupedByDate[jalaaliDate]) {
      groupedByDate[jalaaliDate] = []
    }
    groupedByDate[jalaaliDate].push(comm)
  })

  // Sort dates
  const sortedDates = Object.keys(groupedByDate).sort()

  // Build the report data with day grouping
  const reportData: any[] = []
  let rowNumber = 1
  let currentWeek: string | null = null
  let currentDay: string | null = null
  let weeklyTotals: number[] = []
  let weekCommunications: number = 0

  // Add title row
  reportData.push([`Monthly Report - ${monthLabel}`])
  reportData.push([])
  
  // Add header
  reportData.push(["No.", "Day", "Date", "Contact", "Summary", "Outcome"])

  sortedDates.forEach((jalaaliDate, dateIndex) => {
    const comms = groupedByDate[jalaaliDate]
    const christianDateFromJalaali = moment(jalaaliDate, 'jYYYY/jMM/jD').toDate()
    // Sunday=0, Monday=1, ..., Saturday=6 in JavaScript
    // We need: Shanbe=0, Yekshanbe=1, ..., Jome=6
    const jDayOfWeek = christianDateFromJalaali.getDay()
    const persianDayIndex = (jDayOfWeek + 1) % 7
    const dayName = persianDayNames[persianDayIndex]
    
    // Calculate week number (Shanbe = start of week)
    const jDateParts = jalaaliDate.split('/').map(Number)
    const dayOfMonth = jDateParts[2]
    const weekNumber = Math.ceil(dayOfMonth / 7)
    const weekLabel = `Week ${weekNumber}`

    // Add day separator if new day (not the first date)
    if (currentDay !== null && currentDay !== jalaaliDate) {
      reportData.push(["", "─".repeat(10), "─".repeat(14), "─".repeat(25), "─".repeat(45), "─".repeat(25)])
    }

    // Add week separator if new week
    if (currentWeek !== null && currentWeek !== weekLabel) {
      // Add weekly total before week separator
      reportData.push(["", "", "", "", `Week Total:`, weekCommunications.toString()])
      reportData.push(["", "═".repeat(10), "═".repeat(14), "═".repeat(25), "═".repeat(45), "═".repeat(25)])
      reportData.push([])
      weeklyTotals.push(weekCommunications)
      weekCommunications = 0
    }
    
    currentWeek = weekLabel
    currentDay = jalaaliDate

    comms.forEach((comm) => {
      reportData.push([
        rowNumber.toString(),
        dayName,
        jalaaliDate,
        comm.contact.name,
        comm.summary,
        comm.outcomes || "___",
      ])
      rowNumber++
      weekCommunications++
    })
  })

  // Add last week total
  if (weekCommunications > 0) {
    reportData.push(["", "", "", "", `Week Total:`, weekCommunications.toString()])
    weeklyTotals.push(weekCommunications)
  }

  // Add separator and monthly total
  reportData.push([])
  reportData.push(["", "═".repeat(10), "═".repeat(14), "═".repeat(25), "═".repeat(45), "═".repeat(25)])
  reportData.push(["", "", "", "", `MONTHLY TOTAL:`, communications.length.toString()])
  reportData.push(["", "", "", "", `Total Weeks:`, weeklyTotals.length.toString()])
  reportData.push(["", "", "", "", `Avg per Week:`, Math.round(communications.length / weeklyTotals.length).toString()])

  // Create the worksheet
  const ws = XLSX.utils.aoa_to_sheet(reportData)
  
  // Set column widths
  ws['!cols'] = [
    { wch: 6 },  // No.
    { wch: 14 }, // Day
    { wch: 14 }, // Date
    { wch: 25 }, // Contact
    { wch: 45 }, // Summary
    { wch: 25 }, // Outcome
  ]

  XLSX.utils.book_append_sheet(wb, ws, "Communications")

  // Sheet 2: Detailed View
  const detailedData = [
    ["No.", "Day", "Date (Jalaali)", "Date (Christian)", "Contact", "Company", "Phone", "Type", "Summary", "Important Info", "Agreements", "Outcome", "Next Steps"],
  ]

  let detailRowNum = 1
  sortedDates.forEach((jalaaliDate) => {
      const comms = groupedByDate[jalaaliDate]
      const d = moment(jalaaliDate, 'jYYYY/jMM/jD').toDate()
      const christianDateFromJalaali = moment(jalaaliDate, 'jYYYY/jMM/jD').toDate()
      const jDayOfWeek = christianDateFromJalaali.getDay()
      const persianDayIndex = (jDayOfWeek + 1) % 7
      const dayName = persianDayNames[persianDayIndex]
      const christianDate = d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })

    comms.forEach((comm) => {
      detailedData.push([
        detailRowNum.toString(),
        dayName,
        jalaaliDate,
        christianDate,
        comm.contact.name,
        comm.contact.company || "",
        comm.contact.phoneNumber || "",
        comm.type,
        comm.summary,
        comm.importantInfo || "",
        comm.agreements || "",
        comm.outcomes || "",
        comm.nextSteps || "",
      ])
      detailRowNum++
    })
  })

  const wsDetailed = XLSX.utils.aoa_to_sheet(detailedData)
  wsDetailed['!cols'] = [
    { wch: 6 },  // No.
    { wch: 14 }, // Day
    { wch: 14 }, // Date (Jalaali)
    { wch: 14 }, // Date (Christian)
    { wch: 25 }, // Contact
    { wch: 20 }, // Company
    { wch: 18 }, // Phone
    { wch: 12 }, // Type
    { wch: 45 }, // Summary
    { wch: 30 }, // Important Info
    { wch: 30 }, // Agreements
    { wch: 25 }, // Outcome
    { wch: 30 }, // Next Steps
  ]
  XLSX.utils.book_append_sheet(wb, wsDetailed, "Detailed View")

  // Sheet 3: Weekly Summary
  const weeklySummaryData = [
    ["Week", "Communications", "Percentage of Month"],
  ]
  
  weeklyTotals.forEach((total, index) => {
    const percentage = Math.round((total / communications.length) * 100)
    weeklySummaryData.push([
      `Week ${index + 1}`,
      total.toString(),
      `${percentage}%`,
    ])
  })

  weeklySummaryData.push([])
  weeklySummaryData.push(["TOTAL", communications.length.toString(), "100%"])

  const wsWeekly = XLSX.utils.aoa_to_sheet(weeklySummaryData)
  wsWeekly['!cols'] = [{ wch: 15 }, { wch: 20 }, { wch: 20 }]
  XLSX.utils.book_append_sheet(wb, wsWeekly, "Weekly Summary")

  const fileName = `communications_${month.toLowerCase()}_${year}.xlsx`
  XLSX.writeFile(wb, fileName)
}