"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { 
  Search, 
  Users, 
  MessageSquare, 
  Bell, 
  CheckSquare,
  FileText,
  Image,
  Loader2,
  ArrowRight
} from "lucide-react"
import { formatDate } from "@/lib/utils"

interface SearchResult {
  type: "contact" | "communication" | "followup" | "task" | "message" | "knowledge"
  id: string
  title: string
  description: string
  url: string
  date: string
  relevance: string
}

export default function SearchPage() {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    searchInputRef.current?.focus()
  }, [])

  const handleSearch = async () => {
    if (!query.trim()) return

    setLoading(true)
    setSearched(true)

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
      if (res.ok) {
        const data = await res.json()
        setResults(data)
      }
    } catch (error) {
      console.error("Search failed:", error)
    } finally {
      setLoading(false)
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case "contact": return Users
      case "communication": return MessageSquare
      case "followup": return Bell
      case "task": return CheckSquare
      case "message": return FileText
      case "knowledge": return Image
      default: return FileText
    }
  }

  const getColor = (type: string) => {
    switch (type) {
      case "contact": return "text-blue-600 bg-blue-50"
      case "communication": return "text-green-600 bg-green-50"
      case "followup": return "text-yellow-600 bg-yellow-50"
      case "task": return "text-purple-600 bg-purple-50"
      case "message": return "text-indigo-600 bg-indigo-50"
      case "knowledge": return "text-pink-600 bg-pink-50"
      default: return "text-gray-600 bg-gray-50"
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "contact": return "Contact"
      case "communication": return "Communication"
      case "followup": return "Follow-up"
      case "task": return "Task"
      case "message": return "Saved Message"
      case "knowledge": return "Knowledge Item"
      default: return type
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Search</h1>
        <p className="text-gray-500 mt-2">Search across your entire communication memory</p>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              className="w-full pl-10 pr-4 py-3 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Search contacts, notes, follow-ups, OCR text, collections, messages..."
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={loading}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <Search className="h-5 w-5 mr-2" />
                Search
              </>
            )}
          </button>
        </div>

        {/* Search Tips */}
        {!searched && (
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h3 className="text-sm font-medium text-blue-800 mb-2">Search Tips:</h3>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Search for contact names, companies, or positions</li>
              <li>• Find communications by keywords in summaries and notes</li>
              <li>• Search within OCR text extracted from images</li>
              <li>• Look up saved message templates</li>
              <li>• Search follow-ups and tasks by title</li>
            </ul>
          </div>
        )}
      </div>

      {/* Search Results */}
      {searched && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">
              {loading ? "Searching..." : `Results for "${query}"`}
            </h2>
            {!loading && (
              <span className="text-sm text-gray-500">
                {results.length} result{results.length !== 1 ? "s" : ""} found
              </span>
            )}
          </div>

          {loading ? (
            <div className="text-center py-12">
              <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto" />
              <p className="mt-4 text-gray-500">Searching across all modules...</p>
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-4">
              {results.map((result) => {
                const Icon = getIcon(result.type)
                return (
                  <Link
                    key={`${result.type}-${result.id}`}
                    href={result.url}
                    className="block bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start gap-4">
                      <div className={`p-2 rounded-lg ${getColor(result.type)}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded ${getColor(result.type)}`}>
                            {getTypeLabel(result.type)}
                          </span>
                          {result.relevance && (
                            <span className="text-xs text-gray-400">
                              {result.relevance}
                            </span>
                          )}
                        </div>
                        
                        <h3 className="text-lg font-medium text-gray-900">
                          {result.title}
                        </h3>
                        
                        {result.description && (
                          <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                            {result.description}
                          </p>
                        )}
                        
                        {result.date && (
                          <p className="text-xs text-gray-400 mt-2">
                            {formatDate(result.date)}
                          </p>
                        )}
                      </div>

                      <ArrowRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                    </div>
                  </Link>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-12 bg-white rounded-xl shadow-sm">
              <Search className="h-12 w-12 mx-auto text-gray-400" />
              <h3 className="mt-4 text-lg font-medium text-gray-900">No results found</h3>
              <p className="mt-2 text-gray-500">
                Try different keywords or check your spelling.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}