"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { 
  Plus, 
  Search,
  Phone,
  MessageCircle,
  Users,
  Mail,
  FileText,
  User
} from "lucide-react"
import { useState } from "react"
import { formatDateTime } from "@/lib/utils"

interface Communication {
  id: string
  type: string
  summary: string
  outcomes: string | null
  createdAt: string
  contact: {
    id: string
    name: string
  }
}

async function getCommunications(): Promise<Communication[]> {
  const res = await fetch("/api/communications")
  if (!res.ok) throw new Error("Failed to fetch communications")
  return res.json()
}

const typeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  CALL: Phone,
  MESSAGE: MessageCircle,
  MEETING: Users,
  EMAIL: Mail,
  NOTE: FileText,
}

const typeColors: Record<string, string> = {
  CALL: "text-blue-600 bg-blue-50",
  MESSAGE: "text-green-600 bg-green-50",
  MEETING: "text-purple-600 bg-purple-50",
  EMAIL: "text-yellow-600 bg-yellow-50",
  NOTE: "text-gray-600 bg-gray-50",
}

export default function CommunicationsPage() {
  const [search, setSearch] = useState("")

  const { data: communications, isLoading } = useQuery({
    queryKey: ["communications"],
    queryFn: getCommunications,
  })

  const filteredComms = communications?.filter(comm =>
    comm.summary.toLowerCase().includes(search.toLowerCase()) ||
    comm.contact.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Communications</h1>
          <p className="text-gray-500 mt-2">Track all your conversations and interactions</p>
        </div>
        <Link
          href="/dashboard/communications/new"
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="h-5 w-5 mr-2" />
          Log Communication
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search communications..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : filteredComms && filteredComms.length > 0 ? (
        <div className="space-y-4">
          {filteredComms.map((comm) => {
            const Icon = typeIcons[comm.type] || FileText
            return (
              <div key={comm.id} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className={`p-2 rounded-lg ${typeColors[comm.type]}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-gray-500 uppercase">
                          {comm.type}
                        </span>
                        <span className="text-xs text-gray-300">·</span>
                        <Link
                          href={`/dashboard/contacts/${comm.contact.id}`}
                          className="text-sm font-medium text-blue-600 hover:underline"
                        >
                          {comm.contact.name}
                        </Link>
                      </div>
                      <p className="text-gray-900 font-medium">{comm.summary}</p>
                      {comm.outcomes && (
                        <p className="text-sm text-gray-500 mt-2">{comm.outcomes}</p>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-gray-400">
                    {formatDateTime(comm.createdAt)}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <MessageCircle className="h-12 w-12 mx-auto text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No communications yet</h3>
          <p className="mt-2 text-gray-500">Start logging your conversations.</p>
          <Link
            href="/dashboard/communications/new"
            className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            Log First Communication
          </Link>
        </div>
      )}
    </div>
  )
}