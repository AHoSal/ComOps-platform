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
  RefreshCw
} from "lucide-react"
import { useState } from "react"
import { formatDate } from "@/lib/utils"

interface Report {
  id: string
  type: string
  content: string
  period: string
  generatedAt: string
}

interface ReportData {
  dailyStats: {
    callsCompleted: number
    followUpsCompleted: number
    newContacts: number
    tasksCompleted: number
    totalCommunications: number
  }
  weeklyStats: {
    totalCommunications: number
    pendingActions: number
    newRelationships: number
    followUpCompletionRate: number
  }
  topContacts: {
    name: string
    communications: number
    lastContact: string
  }[]
}

async function generateDailyReport(): Promise<Report> {
  const res = await fetch("/api/reports/generate?type=DAILY")
  if (!res.ok) throw new Error("Failed to generate report")
  return res.json()
}

async function generateWeeklyReport(): Promise<Report> {
  const res = await fetch("/api/reports/generate?type=WEEKLY")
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

  const { data: reports, isLoading, refetch } = useQuery({
    queryKey: ["reports"],
    queryFn: getReports,
  })

  const handleGenerate = async (type: string) => {
    setGenerating(type)
    try {
      const report = type === "DAILY" 
        ? await generateDailyReport()
        : await generateWeeklyReport()
      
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
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {generating === "DAILY" ? (
              <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
            ) : (
              <Calendar className="h-5 w-5 mr-2" />
            )}
            Generate Daily Report
          </button>
          <button
            onClick={() => handleGenerate("WEEKLY")}
            disabled={generating === "WEEKLY"}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            {generating === "WEEKLY" ? (
              <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
            ) : (
              <TrendingUp className="h-5 w-5 mr-2" />
            )}
            Generate Weekly Report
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
                  {selectedReport.type === "DAILY" ? "Daily" : "Weekly"} Report
                </h2>
                <p className="text-sm text-gray-500">
                  Period: {selectedReport.period} · Generated {formatDate(selectedReport.generatedAt)}
                </p>
              </div>
              <button className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                <Download className="h-5 w-5 mr-2" />
                Export
              </button>
            </div>

            {selectedReport.type === "DAILY" ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Phone className="h-5 w-5 text-blue-600" />
                    <span className="text-sm font-medium text-blue-700">Calls Completed</span>
                  </div>
                  <p className="text-3xl font-bold text-blue-900">{data.dailyStats.callsCompleted}</p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckSquare className="h-5 w-5 text-green-600" />
                    <span className="text-sm font-medium text-green-700">Follow-ups Done</span>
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
                    <Clock className="h-5 w-5 text-yellow-600" />
                    <span className="text-sm font-medium text-yellow-700">Total Comms</span>
                  </div>
                  <p className="text-3xl font-bold text-yellow-900">{data.dailyStats.totalCommunications}</p>
                </div>
              </div>
            ) : (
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
                      <span className="text-sm font-medium text-red-700">Pending Actions</span>
                    </div>
                    <p className="text-3xl font-bold text-red-900">{data.weeklyStats.pendingActions}</p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-5 w-5 text-green-600" />
                      <span className="text-sm font-medium text-green-700">New Relationships</span>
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

                {/* Top Contacts */}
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
                            <p className="text-sm text-gray-500">
                              Last contact: {formatDate(contact.lastContact)}
                            </p>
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
              </div>
            )}
          </div>
        )
      })()}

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
                    report.type === "DAILY" ? "bg-blue-100" : "bg-green-100"
                  }`}>
                    <FileText className={`h-5 w-5 ${
                      report.type === "DAILY" ? "text-blue-600" : "text-green-600"
                    }`} />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-gray-900">
                      {report.type === "DAILY" ? "Daily" : "Weekly"} Report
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