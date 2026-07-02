"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { 
  Plus, 
  Search, 
  Phone, 
  Mail, 
  Building2, 
  Tag,
  MoreVertical,
  Edit,
  Trash2
} from "lucide-react"
import { useState } from "react"
import { formatDate } from "@/lib/utils"
import { Users } from "lucide-react"

interface Contact {
  id: string
  name: string
  phoneNumber: string | null
  email: string | null
  company: string | null
  position: string | null
  tags: string
  notes: string | null
  createdAt: string
}

async function getContacts(search?: string): Promise<Contact[]> {
  const params = new URLSearchParams()
  if (search) params.set("search", search)
  const res = await fetch(`/api/contacts?${params}`)
  if (!res.ok) throw new Error("Failed to fetch contacts")
  return res.json()
}

export default function ContactsPage() {
  const [search, setSearch] = useState("")
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null)

  const { data: contacts, isLoading, refetch } = useQuery({
    queryKey: ["contacts", search],
    queryFn: () => getContacts(search),
  })

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: "DELETE" })
      if (res.ok) {
        refetch()
        setShowDeleteModal(null)
      }
    } catch (error) {
      console.error("Failed to delete contact:", error)
    }
  }

  const parseTags = (tags: string): string[] => {
    try {
      return JSON.parse(tags)
    } catch {
      return []
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Contacts</h1>
          <p className="text-gray-500 mt-2">Manage your contacts and relationships</p>
        </div>
        <Link
          href="/dashboard/contacts/new"
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Contact
        </Link>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search contacts by name, company, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Contacts List */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading contacts...</p>
        </div>
      ) : contacts && contacts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {contacts.map((contact) => (
            <div
              key={contact.id}
              className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <Link
                    href={`/dashboard/contacts/${contact.id}`}
                    className="text-lg font-semibold text-gray-900 hover:text-blue-600"
                  >
                    {contact.name}
                  </Link>
                  {contact.company && (
                    <div className="flex items-center mt-1 text-sm text-gray-500">
                      <Building2 className="h-4 w-4 mr-1" />
                      {contact.company}
                      {contact.position && ` · ${contact.position}`}
                    </div>
                  )}
                </div>
                <div className="relative group">
                  <button className="p-1 hover:bg-gray-100 rounded">
                    <MoreVertical className="h-5 w-5 text-gray-400" />
                  </button>
                  <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 hidden group-hover:block z-10">
                    <Link
                      href={`/dashboard/contacts/${contact.id}/edit`}
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Link>
                    <button
                      onClick={() => setShowDeleteModal(contact.id)}
                      className="flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                {contact.phoneNumber && (
                  <div className="flex items-center text-sm text-gray-600">
                    <Phone className="h-4 w-4 mr-2 text-gray-400" />
                    {contact.phoneNumber}
                  </div>
                )}
                {contact.email && (
                  <div className="flex items-center text-sm text-gray-600">
                    <Mail className="h-4 w-4 mr-2 text-gray-400" />
                    {contact.email}
                  </div>
                )}
              </div>

              {contact.tags && parseTags(contact.tags).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {parseTags(contact.tags).map((tag: string, index: number) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full"
                    >
                      <Tag className="h-3 w-3 mr-1" />
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-400">
                  Added {formatDate(contact.createdAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <Users className="h-12 w-12 mx-auto text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No contacts yet</h3>
          <p className="mt-2 text-gray-500">Get started by adding your first contact.</p>
          <Link
            href="/dashboard/contacts/new"
            className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add First Contact
          </Link>
        </div>
      )}
    </div>
  )
}