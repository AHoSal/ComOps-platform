"use client"

import { useState, useEffect, useRef, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Search, Plus, User, X, Upload } from "lucide-react"
import Link from "next/link"
import moment from "moment-jalaali"

interface Contact {
  id: string
  name: string
  company: string | null
}

function NewInvoiceContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselectedContactId = searchParams.get("contactId")

  const [contacts, setContacts] = useState<Contact[]>([])
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([])
  const [contactSearch, setContactSearch] = useState("")
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [showContactDropdown, setShowContactDropdown] = useState(false)
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    amount: "",
    invoiceDate: "",
    notes: "",
    status: "PENDING",
  })
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const dropdownRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchContacts()
    if (preselectedContactId) {
      findAndSelectContact(preselectedContactId)
    }
  }, [preselectedContactId])

  useEffect(() => {
    if (contactSearch.trim()) {
      const filtered = contacts.filter(contact =>
        contact.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
        (contact.company && contact.company.toLowerCase().includes(contactSearch.toLowerCase()))
      )
      setFilteredContacts(filtered)
    } else {
      setFilteredContacts(contacts.slice(0, 10))
    }
  }, [contactSearch, contacts])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowContactDropdown(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const fetchContacts = async () => {
    try {
      const res = await fetch("/api/contacts")
      if (res.ok) {
        const data = await res.json()
        setContacts(data)
        setFilteredContacts(data.slice(0, 10))
      }
    } catch (error) {
      console.error("Failed to fetch contacts:", error)
    }
  }

  const findAndSelectContact = async (id: string) => {
    try {
      const res = await fetch(`/api/contacts/${id}`)
      if (res.ok) {
        const contact = await res.json()
        setSelectedContact(contact)
        setContactSearch(contact.name)
      }
    } catch (error) {
      console.error("Failed to fetch contact:", error)
    }
  }

  const selectContact = (contact: Contact) => {
    setSelectedContact(contact)
    setContactSearch(contact.name)
    setShowContactDropdown(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedContact) {
      setError("Please select a contact")
      return
    }
    setLoading(true)
    setError("")

    try {
      let fileUrl = null
      let fileType = null

      if (file) {
        const uploadFormData = new FormData()
        uploadFormData.append("files", file)
        
        const uploadRes = await fetch("/api/knowledge/upload", {
          method: "POST",
          body: uploadFormData,
        })
        
        if (uploadRes.ok) {
          const uploadedFiles = await uploadRes.json()
          if (uploadedFiles.length > 0) {
            fileUrl = uploadedFiles[0].url
            fileType = uploadedFiles[0].type
          }
        }
      }

      const payload = {
        contactId: selectedContact.id,
        ...formData,
        fileUrl,
        fileType,
      }

      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to create invoice")
      }

      router.push("/dashboard/invoices")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  const getShamsiDate = (dateStr: string): string => {
    if (!dateStr) return ""
    return moment(dateStr).format('jYYYY/jMM/jDD')
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <Link href="/dashboard/invoices" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Invoices
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">New Invoice</h1>
        <p className="text-gray-500 mt-2">Create an invoice for a contact</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 space-y-6">
        {/* Contact Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Contact *</label>
          <div className="relative" ref={dropdownRef}>
            {selectedContact ? (
              <div className="flex items-center justify-between p-3 border border-gray-300 rounded-lg bg-gray-50">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                    <User className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{selectedContact.name}</p>
                    {selectedContact.company && (
                      <p className="text-xs text-gray-500">{selectedContact.company}</p>
                    )}
                  </div>
                </div>
                <button type="button" onClick={() => setSelectedContact(null)} className="p-1 hover:bg-gray-200 rounded">
                  <X className="h-4 w-4 text-gray-400" />
                </button>
              </div>
            ) : (
              <div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search contacts..."
                    value={contactSearch}
                    onChange={(e) => {
                      setContactSearch(e.target.value)
                      setShowContactDropdown(true)
                    }}
                    onFocus={() => setShowContactDropdown(true)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                {showContactDropdown && (
                  <div className="absolute z-20 mt-1 w-full bg-white rounded-lg shadow-lg border border-gray-200 max-h-60 overflow-y-auto">
                    {filteredContacts.map((contact) => (
                      <button
                        key={contact.id}
                        type="button"
                        onClick={() => selectContact(contact)}
                        className="w-full flex items-center px-4 py-3 hover:bg-gray-50 border-b border-gray-100"
                      >
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                          <span className="text-sm font-medium text-blue-600">{contact.name.charAt(0).toUpperCase()}</span>
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-medium text-gray-900">{contact.name}</p>
                          {contact.company && <p className="text-xs text-gray-500">{contact.company}</p>}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Title *</label>
          <input
            type="text"
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="e.g., Product Purchase Invoice"
          />
        </div>

        {/* Amount and Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
            <input
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="0.00"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="PENDING">Pending</option>
              <option value="PAID">Paid</option>
              <option value="OVERDUE">Overdue</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Invoice Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Date</label>
          <input
            type="date"
            value={formData.invoiceDate}
            onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {formData.invoiceDate && (
            <p className="text-xs text-blue-600 mt-1">{getShamsiDate(formData.invoiceDate)}</p>
          )}
        </div>

        {/* File Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Invoice File (Optional)</label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            <Upload className="h-4 w-4 mr-2" />
            {file ? file.name : "Upload file"}
          </button>
          {file && (
            <button
              type="button"
              onClick={() => setFile(null)}
              className="ml-2 text-xs text-red-600 hover:underline"
            >
              Remove
            </button>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Invoice description..."
          />
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Additional notes..."
          />
        </div>

        <div className="flex justify-end gap-4 pt-4">
          <Link href="/dashboard/invoices" className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Invoice"}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function NewInvoicePage() {
  return (
    <Suspense fallback={<div className="text-center py-12">Loading...</div>}>
      <NewInvoiceContent />
    </Suspense>
  )
}