"use client"

import { useQuery } from "@tanstack/react-query"
import { 
  FileText, 
  Download, 
  Calendar,
  Phone,
  CheckSquare,
  Users,
  TrendingUp,
  Clock,
  RefreshCw,
  BarChart3,
  CheckCircle
} from "lucide-react"
import { useState } from "react"
import { formatDate } from "@/lib/utils"
import { exportToExcel, exportMonthlyCommunicationsToExcel } from "@/lib/excel-export"
import moment from "moment-jalaali"

interface Report {
  id: string
  type: string
  content: string
  period: string
  generatedAt: string
}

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

async function generateReport(type: string): Promise<Report> {
  const res = await fetch(`/api/reports/generate?type=${type}`)
  if (!res.ok) throw new Error("Failed to generate report")
  return res.json()
}

async function getReports(): Promise<Report[]> {
  const res = await fetch("/api/reports")
  if (!res.ok) throw new Error("Failed to fetch reports")
  return res.json()
}

export default function ReportsPage() {
  const [generating, setGenerating] = useState<string | null>(null)
  const [selectedReport, setSelectedReport] = useState<Report | null>(null)
  const [exportingMonth, setExportingMonth] = useState(false)
  const [selectedChristianMonth, setSelectedChristianMonth] = useState("")
  const [selectedJalaaliMonth, setSelectedJalaaliMonth] = useState("")
  const [activeMonthType, setActiveMonthType] = useState<"christian" | "jalaali" | null>(null)

  const { data: reports, isLoading, refetch } = useQuery({
    queryKey: ["reports"],
    queryFn: getReports,
  })

  const handleGenerate = async (type: string) => {
    setGenerating(type)
    try {
      const report = await generateReport(type)
      setSelectedReport(report)
      refetch()
    } catch (error) {
      console.error("Failed to generate report:", error)
    } finally {
      setGenerating(null)
    }
  }

  const parseReportContent = (content: string): ReportData | null => {
    try {
      return JSON.parse(content)
    } catch {
      return null
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-500 mt-2">Automated communication activity reports</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => handleGenerate("DAILY")}
            disabled={generating === "DAILY"}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {generating === "DAILY" ? (
              <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
            ) : (
              <Calendar className="h-5 w-5 mr-2" />
            )}
            Daily
          </button>
          <button
            onClick={() => handleGenerate("WEEKLY")}
            disabled={generating === "WEEKLY"}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            {generating === "WEEKLY" ? (
              <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
            ) : (
              <TrendingUp className="h-5 w-5 mr-2" />
            )}
            Weekly
          </button>
          <button
            onClick={() => handleGenerate("MONTHLY")}
            disabled={generating === "MONTHLY"}
            className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
          >
            {generating === "MONTHLY" ? (
              <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
            ) : (
              <BarChart3 className="h-5 w-5 mr-2" />
            )}
            Monthly
          </button>
        </div>
      </div>

      {/* Generated Report Display */}
      {selectedReport && (() => {
        const data = parseReportContent(selectedReport.content)
        if (!data) return null

        return (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {selectedReport.type === "DAILY" ? "Daily" : selectedReport.type === "WEEKLY" ? "Weekly" : "Monthly"} Report
                </h2>
                <p className="text-sm text-gray-500">
                  Period: {selectedReport.period} · Generated {formatDate(selectedReport.generatedAt)}
                </p>
              </div>
              <button
                onClick={() => {
                  if (data) {
                    exportToExcel(data, selectedReport.type, selectedReport.period)
                  }
                }}
                className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Download className="h-5 w-5 mr-2" />
                Export to Excel
              </button>
            </div>

            {selectedReport.type === "DAILY" && data.dailyStats && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Phone className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium text-blue-700">Calls</span>
                  </div>
                  <p className="text-3xl font-bold text-blue-900">{data.dailyStats.callsCompleted}</p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckSquare className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium text-green-700">Follow-ups</span>
                  </div>
                  <p className="text-3xl font-bold text-green-900">{data.dailyStats.followUpsCompleted}</p>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="h-5 w-5 text-purple-600" />
                    <span className="text-sm font-medium text-purple-700">New Contacts</span>
                  </div>
                  <p className="text-3xl font-bold text-purple-900">{data.dailyStats.newContacts}</p>
                </div>
                <div className="p-4 bg-yellow-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckSquare className="h-5 w-5 text-yellow-600" />
                    <span className="text-sm font-medium text-yellow-700">Tasks Done</span>
                  </div>
                  <p className="text-3xl font-bold text-yellow-900">{data.dailyStats.tasksCompleted}</p>
                </div>
                <div className="p-4 bg-indigo-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="h-5 w-5 text-indigo-600" />
                    <span className="text-sm font-medium text-indigo-700">Total Comms</span>
                  </div>
                  <p className="text-3xl font-bold text-indigo-900">{data.dailyStats.totalCommunications}</p>
                </div>
              </div>
            )}

            {selectedReport.type === "WEEKLY" && data.weeklyStats && (
              <div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Phone className="h-5 w-5 text-blue-600" />
                      <span className="text-sm font-medium text-blue-700">Total Comms</span>
                    </div>
                    <p className="text-3xl font-bold text-blue-900">{data.weeklyStats.totalCommunications}</p>
                  </div>
                  <div className="p-4 bg-red-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-5 w-5 text-red-600" />
                      <span className="text-sm font-medium text-red-700">Pending</span>
                    </div>
                    <p className="text-3xl font-bold text-red-900">{data.weeklyStats.pendingActions}</p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-5 w-5 text-green-600" />
                      <span className="text-sm font-medium text-green-700">New Contacts</span>
                    </div>
                    <p className="text-3xl font-bold text-green-900">{data.weeklyStats.newRelationships}</p>
                  </div>
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckSquare className="h-5 w-5 text-purple-600" />
                      <span className="text-sm font-medium text-purple-700">Follow-up Rate</span>
                    </div>
                    <p className="text-3xl font-bold text-purple-900">{data.weeklyStats.followUpCompletionRate}%</p>
                  </div>
                </div>

                {data.topContacts && data.topContacts.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Most Active Contacts</h3>
                    <div className="space-y-3">
                      {data.topContacts.map((contact, index) => (
                        <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                              <span className="text-sm font-medium text-blue-600">
                                {contact.name.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{contact.name}</p>
                              <p className="text-sm text-gray-500">Last contact: {formatDate(contact.lastContact)}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-gray-900">{contact.communications}</p>
                            <p className="text-xs text-gray-500">communications</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedReport.type === "MONTHLY" && data.monthlyStats && (
              <div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-8">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Phone className="h-5 w-5 text-blue-600" />
                      <span className="text-sm font-medium text-blue-700">Total Comms</span>
                    </div>
                    <p className="text-3xl font-bold text-blue-900">{data.monthlyStats.totalCommunications}</p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckSquare className="h-5 w-5 text-green-600" />
                      <span className="text-sm font-medium text-green-700">Follow-ups Done</span>
                    </div>
                    <p className="text-3xl font-bold text-green-900">{data.monthlyStats.completedFollowUps}</p>
                  </div>
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-5 w-5 text-purple-600" />
                      <span className="text-sm font-medium text-purple-700">New Contacts</span>
                    </div>
                    <p className="text-3xl font-bold text-purple-900">{data.monthlyStats.newContacts}</p>
                  </div>
                  <div className="p-4 bg-yellow-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <BarChart3 className="h-5 w-5 text-yellow-600" />
                      <span className="text-sm font-medium text-yellow-700">Top Comm Type</span>
                    </div>
                    <p className="text-2xl font-bold text-yellow-900">{data.monthlyStats.topCommunicationType}</p>
                  </div>
                  <div className="p-4 bg-indigo-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="h-5 w-5 text-indigo-600" />
                      <span className="text-sm font-medium text-indigo-700">Avg Comms/Day</span>
                    </div>
                    <p className="text-3xl font-bold text-indigo-900">{data.monthlyStats.averageCommunicationsPerDay}</p>
                  </div>
                  <div className="p-4 bg-red-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckSquare className="h-5 w-5 text-red-600" />
                      <span className="text-sm font-medium text-red-700">Follow-up Rate</span>
                    </div>
                    <p className="text-3xl font-bold text-red-900">{data.monthlyStats.followUpCompletionRate}%</p>
                  </div>
                </div>

                {data.topContacts && data.topContacts.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Most Active Contacts This Month</h3>
                    <div className="space-y-3">
                      {data.topContacts.map((contact, index) => (
                        <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                              <span className="text-sm font-medium text-blue-600">
                                {contact.name.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{contact.name}</p>
                              <p className="text-sm text-gray-500">Last contact: {formatDate(contact.lastContact)}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-gray-900">{contact.communications}</p>
                            <p className="text-xs text-gray-500">communications</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })()}

      {/* Monthly Communications Export */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Export Monthly Communications</h2>
            <p className="text-sm text-gray-500 mt-1">
              Download a detailed Excel report of all communications logged for a specific month
            </p>
          </div>
          <button
            onClick={async () => {
              setExportingMonth(true)
              try {
                let url = ""
                
                if (activeMonthType === "christian" && selectedChristianMonth) {
                  url = `/api/reports/monthly-communications?month=${selectedChristianMonth}`
                } else if (activeMonthType === "jalaali" && selectedJalaaliMonth) {
                  url = `/api/reports/monthly-communications?jalaaliMonth=${selectedJalaaliMonth}`
                } else {
                  url = "/api/reports/monthly-communications"
                }
                  
                const res = await fetch(url)
                if (!res.ok) throw new Error("Failed to fetch data")
                
                const data = await res.json()
                exportMonthlyCommunicationsToExcel(
                  data.communications,
                  data.month,
                  data.year,
                  data.isJalaali || false
                )
              } catch (error) {
                console.error("Export failed:", error)
                alert("Failed to export monthly report. Please try again.")
              } finally {
                setExportingMonth(false)
              }
            }}
            disabled={exportingMonth}
            className="flex items-center px-5 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            {exportingMonth ? (
              <>
                <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-5 w-5 mr-2" />
                Export Monthly Report
              </>
            )}
          </button>
        </div>

        {/* Month Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Christian Month */}
          <div className={`p-4 rounded-lg border-2 transition-colors ${
            activeMonthType === "christian" 
              ? "border-blue-300 bg-blue-50" 
              : "border-gray-200 bg-gray-50"
          }`}>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Christian Month (Gregorian)
            </label>
            <input
              type="month"
              value={selectedChristianMonth}
              onChange={(e) => {
                setSelectedChristianMonth(e.target.value)
                setActiveMonthType("christian")
                setSelectedJalaaliMonth("")
              }}
              disabled={activeMonthType === "jalaali"}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                activeMonthType === "jalaali" 
                  ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed" 
                  : "bg-white border-gray-300"
              }`}
            />
            {activeMonthType === "christian" && selectedChristianMonth && (
              <p className="text-xs text-blue-600 mt-2 flex items-center">
                <CheckCircle className="h-3 w-3 mr-1" />
                Selected: {selectedChristianMonth}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                if (activeMonthType === "christian") {
                  setActiveMonthType(null)
                  setSelectedChristianMonth("")
                } else {
                  setActiveMonthType("christian")
                  setSelectedJalaaliMonth("")
                }
              }}
              className={`mt-3 text-xs font-medium ${
                activeMonthType === "christian" 
                  ? "text-red-600 hover:text-red-700" 
                  : "text-blue-600 hover:text-blue-700"
              }`}
            >
              {activeMonthType === "christian" ? "Clear selection" : "Use Christian month"}
            </button>
          </div>

          {/* Jalaali Month */}
          <div className={`p-4 rounded-lg border-2 transition-colors ${
            activeMonthType === "jalaali" 
              ? "border-green-300 bg-green-50" 
              : "border-gray-200 bg-gray-50"
          }`}>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Jalaali Month (Shamsi/Hijri)
            </label>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={selectedJalaaliMonth ? selectedJalaaliMonth.split("-")[0] : ""}
                  onChange={(e) => {
                    const year = e.target.value
                    const currentMonth = selectedJalaaliMonth ? selectedJalaaliMonth.split("-")[1] : "01"
                    setSelectedJalaaliMonth(`${year}-${currentMonth}`)
                    setActiveMonthType("jalaali")
                    setSelectedChristianMonth("")
                  }}
                  disabled={activeMonthType === "christian"}
                  className={`px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    activeMonthType === "christian" 
                      ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed" 
                      : "bg-white border-gray-300"
                  }`}
                >
                  <option value="">Select year</option>
                  {Array.from({ length: 10 }, (_, i) => {
                    const year = 1400 + i
                    return <option key={year} value={year}>{year}</option>
                  })}
                </select>
                <select
                  value={selectedJalaaliMonth ? selectedJalaaliMonth.split("-")[1] : ""}
                  onChange={(e) => {
                    const month = e.target.value
                    const currentYear = selectedJalaaliMonth ? selectedJalaaliMonth.split("-")[0] : "1404"
                    setSelectedJalaaliMonth(`${currentYear}-${month}`)
                    setActiveMonthType("jalaali")
                    setSelectedChristianMonth("")
                  }}
                  disabled={activeMonthType === "christian"}
                  className={`px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
                    activeMonthType === "christian" 
                      ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed" 
                      : "bg-white border-gray-300"
                  }`}
                >
                  <option value="">Select month</option>
                  {[
                    { value: "01", label: "Farvardin" },
                    { value: "02", label: "Ordibehesht" },
                    { value: "03", label: "Khordad" },
                    { value: "04", label: "Tir" },
                    { value: "05", label: "Mordad" },
                    { value: "06", label: "Shahrivar" },
                    { value: "07", label: "Mehr" },
                    { value: "08", label: "Aban" },
                    { value: "09", label: "Azar" },
                    { value: "10", label: "Dey" },
                    { value: "11", label: "Bahman" },
                    { value: "12", label: "Esfand" },
                  ].map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
              {activeMonthType === "jalaali" && selectedJalaaliMonth && (() => {
                const [jYear, jMonth] = selectedJalaaliMonth.split("-")
                const monthNames = [
                  "Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar",
                  "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand"
                ]
                const monthName = monthNames[parseInt(jMonth) - 1]
                
                return (
                  <p className="text-xs text-green-600 mt-2">
                    <span className="flex items-center">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      {monthName} {jYear}
                    </span>
                  </p>
                )
              })()}
            </div>
            <button
              type="button"
              onClick={() => {
                if (activeMonthType === "jalaali") {
                  setActiveMonthType(null)
                  setSelectedJalaaliMonth("")
                } else {
                  setActiveMonthType("jalaali")
                  setSelectedChristianMonth("")
                }
              }}
              className={`mt-3 text-xs font-medium ${
                activeMonthType === "jalaali" 
                  ? "text-red-600 hover:text-red-700" 
                  : "text-green-600 hover:text-green-700"
              }`}
            >
              {activeMonthType === "jalaali" ? "Clear selection" : "Use Jalaali month"}
            </button>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-green-50 rounded-lg">
            <div className="flex items-center gap-2 mb-1">
              <FileText className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-green-700">Sheet 1 - Summary:</span>
            </div>
            <ul className="text-xs text-green-600 space-y-1 mt-2">
              <li>• Contact name and Jalaali date</li>
              <li>• Communication summary</li>
              <li>• Outcome</li>
            </ul>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center gap-2 mb-1">
              <FileText className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-700">Sheet 2 - Detailed:</span>
            </div>
            <ul className="text-xs text-blue-600 space-y-1 mt-2">
              <li>• Full details with company, phone, type</li>
              <li>• Important info and agreements</li>
              <li>• Next steps</li>
            </ul>
          </div>
          <div className="p-4 bg-purple-50 rounded-lg">
            <div className="flex items-center gap-2 mb-1">
              <FileText className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-700">Format:</span>
            </div>
            <p className="text-xs text-purple-600 mt-2">
              Excel (.xlsx) with two sheets. Dates shown in Jalaali format (1404/04/20).
            </p>
          </div>
        </div>
      </div>

      {/* Previous Reports */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Previous Reports</h2>
        
        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        ) : reports && reports.length > 0 ? (
          <div className="space-y-3">
            {reports.map((report) => (
              <button
                key={report.id}
                onClick={() => setSelectedReport(report)}
                className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${
                    report.type === "DAILY" ? "bg-blue-100" : 
                    report.type === "WEEKLY" ? "bg-green-100" : "bg-purple-100"
                  }`}>
                    <FileText className={`h-5 w-5 ${
                      report.type === "DAILY" ? "text-blue-600" : 
                      report.type === "WEEKLY" ? "text-green-600" : "text-purple-600"
                    }`} />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-gray-900">
                      {report.type === "DAILY" ? "Daily" : report.type === "WEEKLY" ? "Weekly" : "Monthly"} Report
                    </p>
                    <p className="text-sm text-gray-500">
                      {report.period} · Generated {formatDate(report.generatedAt)}
                    </p>
                  </div>
                </div>
                <span className="text-sm text-blue-600">View →</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <FileText className="h-12 w-12 mx-auto text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">No reports yet</h3>
            <p className="mt-2 text-gray-500">
              Generate your first report to see communication insights.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}