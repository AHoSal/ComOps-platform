"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"

interface Communication {
  id: string
  contactId: string
  type: string
  summary: string
  importantInfo: string | null
  agreements: string | null
  outcomes: string | null
  nextSteps: string | null
  contact: {
    id: string
    name: string
  }
}

async function getCommunication(id: string): Promise<Communication> {
  const res = await fetch(`/api/communications/${id}`)
  if (!res.ok) throw new Error("Failed to fetch communication")
  return res.json()
}

export default function EditCommunicationPage() {
  const router = useRouter()
  const params = useParams()
  const commId = params.id as string

  const { data: communication, isLoading } = useQuery({
    queryKey: ["communication", commId],
    queryFn: () => getCommunication(commId),
  })

  const [formData, setFormData] = useState({
    type: "CALL",
    summary: "",
    importantInfo: "",
    agreements: "",
    outcomes: "",
    nextSteps: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (communication) {
      setFormData({
        type: communication.type,
        summary: communication.summary,
        importantInfo: communication.importantInfo || "",
        agreements: communication.agreements || "",
        outcomes: communication.outcomes || "",
        nextSteps: communication.nextSteps || "",
      })
    }
  }, [communication])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const res = await fetch(`/api/communications/${commId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to update communication")
      }

      router.push(`/dashboard/contacts/${communication?.contactId}`)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
      </div>
    )
  }

  const communicationTypes = [
    { value: "CALL", label: "Call" },
    { value: "MESSAGE", label: "Message" },
    { value: "MEETING", label: "Meeting" },
    { value: "EMAIL", label: "Email" },
    { value: "NOTE", label: "Note" },
  ]

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <Link
          href={`/dashboard/contacts/${communication?.contactId}`}
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Contact
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Edit Communication</h1>
        <p className="text-gray-500 mt-2">With {communication?.contact.name}</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Communication Type *
          </label>
          <select
            required
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {communicationTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Summary *
          </label>
          <textarea
            required
            value={formData.summary}
            onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Important Information
          </label>
          <textarea
            value={formData.importantInfo}
            onChange={(e) => setFormData({ ...formData, importantInfo: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Agreements Made
          </label>
          <textarea
            value={formData.agreements}
            onChange={(e) => setFormData({ ...formData, agreements: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Outcomes
          </label>
          <textarea
            value={formData.outcomes}
            onChange={(e) => setFormData({ ...formData, outcomes: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Next Steps
          </label>
          <textarea
            value={formData.nextSteps}
            onChange={(e) => setFormData({ ...formData, nextSteps: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="flex justify-end gap-4 pt-4">
          <Link
            href={`/dashboard/contacts/${communication?.contactId}`}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  )
}