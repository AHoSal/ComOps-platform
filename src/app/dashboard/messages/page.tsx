"use client"

import { useQuery } from "@tanstack/react-query"
import { 
  Plus, 
  Search, 
  Copy, 
  Check,
  Edit,
  Trash2,
  Tag,
  MessageSquare,
  Building2,
  FileText,
  Send,
  CreditCard,
  Phone
} from "lucide-react"
import { useState } from "react"
import Link from "next/link"

interface SavedMessage {
  id: string
  title: string
  content: string
  category: string | null
  tags: string
  createdAt: string
}

async function getMessages(): Promise<SavedMessage[]> {
  const res = await fetch("/api/messages")
  if (!res.ok) throw new Error("Failed to fetch messages")
  return res.json()
}

const categoryIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  COMPANY_INFO: Building2,
  PRODUCT_DESC: FileText,
  COMMON_REPLY: MessageSquare,
  PAYMENT_DETAILS: CreditCard,
  CONTACT_INFO: Phone,
  CUSTOM: FileText,
}

const categoryLabels: Record<string, string> = {
  COMPANY_INFO: "Company Information",
  PRODUCT_DESC: "Product Description",
  COMMON_REPLY: "Common Reply",
  PAYMENT_DETAILS: "Payment Details",
  CONTACT_INFO: "Contact Information",
  CUSTOM: "Custom",
}

export default function MessagesPage() {
  const [search, setSearch] = useState("")
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [showNewMessage, setShowNewMessage] = useState(false)
  const [newMessage, setNewMessage] = useState({
    title: "",
    content: "",
    category: "CUSTOM",
    tags: [] as string[],
  })
  const [tagInput, setTagInput] = useState("")

  const { data: messages, isLoading, refetch } = useQuery({
    queryKey: ["messages"],
    queryFn: getMessages,
  })

  const handleCopy = async (content: string, id: string) => {
    await navigator.clipboard.writeText(content)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleCreateMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newMessage),
      })

      if (res.ok) {
        refetch()
        setShowNewMessage(false)
        setNewMessage({ title: "", content: "", category: "CUSTOM", tags: [] })
      }
    } catch (error) {
      console.error("Failed to create message:", error)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this message?")) return
    try {
      await fetch(`/api/messages/${id}`, { method: "DELETE" })
      refetch()
    } catch (error) {
      console.error("Failed to delete message:", error)
    }
  }

  const addTag = () => {
    if (tagInput.trim() && !newMessage.tags.includes(tagInput.trim())) {
      setNewMessage({
        ...newMessage,
        tags: [...newMessage.tags, tagInput.trim()],
      })
      setTagInput("")
    }
  }

  const filteredMessages = messages?.filter(msg =>
    msg.title.toLowerCase().includes(search.toLowerCase()) ||
    msg.content.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Saved Messages</h1>
          <p className="text-gray-500 mt-2">Store and reuse frequently sent messages</p>
        </div>
        <button
          onClick={() => setShowNewMessage(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="h-5 w-5 mr-2" />
          New Message
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search messages..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* New Message Form */}
      {showNewMessage && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Message</h3>
          <form onSubmit={handleCreateMessage} className="space-y-4">
            <div>
              <input
                type="text"
                required
                value={newMessage.title}
                onChange={(e) => setNewMessage({ ...newMessage, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Message title"
              />
            </div>
            <div>
              <textarea
                required
                value={newMessage.content}
                onChange={(e) => setNewMessage({ ...newMessage, content: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Message content..."
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={newMessage.category}
                  onChange={(e) => setNewMessage({ ...newMessage, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {Object.entries(categoryLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addTag()
                      }
                    }}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Add tag"
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    className="px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
                {newMessage.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {newMessage.tags.map((tag) => (
                      <span key={tag} className="inline-flex items-center px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowNewMessage(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Save Message
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Messages Grid */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : filteredMessages && filteredMessages.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredMessages.map((message) => {
            const Icon = categoryIcons[message.category || "CUSTOM"] || FileText
            return (
              <div key={message.id} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 rounded-lg">
                      <Icon className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{message.title}</h3>
                      <span className="text-xs text-gray-500">
                        {categoryLabels[message.category || "CUSTOM"]}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopy(message.content, message.id)}
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Copy to clipboard"
                    >
                      {copiedId === message.id ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(message.id)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{message.content}</p>
                </div>

                {(() => {
                  try {
                    const tags = JSON.parse(message.tags)
                    return tags.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {tags.map((tag: string, index: number) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full"
                          >
                            <Tag className="h-3 w-3 mr-1" />
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : null
                  } catch {
                    return null
                  }
                })()}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <MessageSquare className="h-12 w-12 mx-auto text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No saved messages</h3>
          <p className="mt-2 text-gray-500">Store your frequently used messages for quick access.</p>
          <button
            onClick={() => setShowNewMessage(true)}
            className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create First Message
          </button>
        </div>
      )}
    </div>
  )
}