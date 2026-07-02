"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { 
  Plus, 
  Bell, 
  CheckCircle, 
  Clock,
  AlertCircle,
  Calendar,
  User,
  MessageSquare,
  Filter
} from "lucide-react"
import { useState } from "react"
import { formatDateTime } from "@/lib/utils"

interface FollowUp {
  id: string
  title: string
  description: string | null
  dueDate: string
  status: string
  outcome: string | null
  outcomeNotes: string | null
  completedAt: string | null
  createdAt: string
  contact: {
    id: string
    name: string
  }
  communication: {
    id: string
    summary: string
  } | null
}

async function getFollowUps(status?: string): Promise<FollowUp[]> {
  const params = new URLSearchParams()
  if (status && status !== "ALL") params.set("status", status)
  const res = await fetch(`/api/follow-ups?${params}`)
  if (!res.ok) throw new Error("Failed to fetch follow-ups")
  return res.json()
}

const outcomeLabels: Record<string, string> = {
  CALLED_NO_ANSWER: "Called, No Answer",
  INFORMATION_DELIVERED: "Information Delivered",
  MEETING_SCHEDULED: "Meeting Scheduled",
  WAITING_RESPONSE: "Waiting for Response",
  CUSTOM: "Custom",
}

export default function FollowUpsPage() {
  const [statusFilter, setStatusFilter] = useState("PENDING")
  const [completingId, setCompletingId] = useState<string | null>(null)
  const [outcomeForm, setOutcomeForm] = useState({
    outcome: "",
    outcomeNotes: "",
  })

  const { data: followUps, isLoading, refetch } = useQuery({
    queryKey: ["follow-ups", statusFilter],
    queryFn: () => getFollowUps(statusFilter),
    refetchInterval: 30000,
  })

  const handleComplete = async (id: string) => {
    try {
      const res = await fetch(`/api/follow-ups/${id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(outcomeForm),
      })

      if (res.ok) {
        refetch()
        setCompletingId(null)
        setOutcomeForm({ outcome: "", outcomeNotes: "" })
      }
    } catch (error) {
      console.error("Failed to complete follow-up:", error)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return new Date() > new Date(followUps?.find(f => f.status === status)?.dueDate || "")
          ? "text-red-600 bg-red-50"
          : "text-yellow-600 bg-yellow-50"
      case "COMPLETED":
        return "text-green-600 bg-green-50"
      case "OVERDUE":
        return "text-red-600 bg-red-50"
      default:
        return "text-gray-600 bg-gray-50"
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Follow-ups</h1>
          <p className="text-gray-500 mt-2">Manage your reminders and follow-up tasks</p>
        </div>
        <Link
          href="/dashboard/follow-ups/new"
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="h-5 w-5 mr-2" />
          New Follow-up
        </Link>
      </div>

      {/* Status Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="flex gap-2">
          {["PENDING", "COMPLETED", "OVERDUE", "ALL"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                statusFilter === status
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {status === "ALL" ? "All" : status.charAt(0) + status.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : followUps && followUps.length > 0 ? (
        <div className="space-y-4">
          {followUps.map((followUp) => {
            const isOverdue = followUp.status === "PENDING" && new Date(followUp.dueDate) < new Date()
            
            return (
              <div key={followUp.id} className="bg-white rounded-xl shadow-sm p-6">
                {completingId === followUp.id ? (
                  // Completion Form
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Complete: {followUp.title}
                    </h3>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Outcome *
                      </label>
                      <select
                        value={outcomeForm.outcome}
                        onChange={(e) => setOutcomeForm({ ...outcomeForm, outcome: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Select outcome</option>
                        {Object.entries(outcomeLabels).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Notes
                      </label>
                      <textarea
                        value={outcomeForm.outcomeNotes}
                        onChange={(e) => setOutcomeForm({ ...outcomeForm, outcomeNotes: e.target.value })}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Additional details about the outcome..."
                      />
                    </div>

                    <div className="flex gap-3 justify-end">
                      <button
                        onClick={() => setCompletingId(null)}
                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleComplete(followUp.id)}
                        disabled={!outcomeForm.outcome}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Complete Follow-up
                      </button>
                    </div>
                  </div>
                ) : (
                  // Follow-up Display
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {followUp.title}
                          </h3>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(followUp.status)}`}>
                            {followUp.status === "PENDING" && isOverdue ? "OVERDUE" : followUp.status}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-sm text-gray-500 mt-2">
                          <span className="flex items-center">
                            <User className="h-4 w-4 mr-1" />
                            <Link
                              href={`/dashboard/contacts/${followUp.contact.id}`}
                              className="text-blue-600 hover:underline"
                            >
                              {followUp.contact.name}
                            </Link>
                          </span>
                          <span className="flex items-center">
                            <Calendar className="h-4 w-4 mr-1" />
                            Due: {formatDateTime(followUp.dueDate)}
                          </span>
                        </div>

                        {followUp.description && (
                          <p className="mt-3 text-sm text-gray-600">{followUp.description}</p>
                        )}

                        {followUp.communication && (
                          <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                            <p className="text-xs text-gray-500 mb-1">Related Communication:</p>
                            <p className="text-sm text-gray-700">{followUp.communication.summary}</p>
                          </div>
                        )}

                        {followUp.status === "COMPLETED" && (
                          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                            <div className="flex items-center gap-2 mb-1">
                              <CheckCircle className="h-4 w-4 text-green-600" />
                              <span className="text-sm font-medium text-green-700">
                                {outcomeLabels[followUp.outcome || ""] || followUp.outcome}
                              </span>
                            </div>
                            {followUp.outcomeNotes && (
                              <p className="text-sm text-green-600 mt-1">{followUp.outcomeNotes}</p>
                            )}
                            {followUp.completedAt && (
                              <p className="text-xs text-green-500 mt-2">
                                Completed {formatDateTime(followUp.completedAt)}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {followUp.status === "PENDING" && (
                        <button
                          onClick={() => setCompletingId(followUp.id)}
                          className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Complete
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <Bell className="h-12 w-12 mx-auto text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No follow-ups</h3>
          <p className="mt-2 text-gray-500">
            {statusFilter === "PENDING" 
              ? "You're all caught up! No pending follow-ups."
              : "No follow-ups in this category."}
          </p>
        </div>
      )}
    </div>
  )
}