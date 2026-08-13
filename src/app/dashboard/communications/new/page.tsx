"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Search, Plus, User, X } from "lucide-react"
import Link from "next/link"
import { Suspense } from "react"
import moment from "moment-jalaali"

interface Contact {
  id: string
  name: string
  company: string | null
  email: string | null
}

function NewCommunicationContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preselectedContactId = searchParams.get("contactId")
  const isNewContact = preselectedContactId === "new"

  const [contacts, setContacts] = useState<Contact[]>([])
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([])
  const [contactSearch, setContactSearch] = useState("")
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [showContactDropdown, setShowContactDropdown] = useState(false)
  const [showNewContactForm, setShowNewContactForm] = useState(isNewContact)
  const [newContactForm, setNewContactForm] = useState({
    name: "",
    phoneNumber: "",
    email: "",
    company: "",
    position: "",
    tags: [] as string[],
  })
  const [tagInput, setTagInput] = useState("")
  const [formData, setFormData] = useState({
    type: "CALL",
    summary: "",
    importantInfo: "",
    agreements: "",
    outcomes: "",
    nextSteps: "",
    createFollowUp: false,
    followUpTitle: "",
    followUpDueDate: "",
    customDate: "",
    customTime: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const searchInputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchContacts()
    if (preselectedContactId && preselectedContactId !== "new") {
      findAndSelectContact(preselectedContactId)
    }
  }, [preselectedContactId])

  useEffect(() => {
    if (contactSearch.trim()) {
      const filtered = contacts.filter(contact =>
        contact.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
        (contact.company && contact.company.toLowerCase().includes(contactSearch.toLowerCase())) ||
        (contact.email && contact.email.toLowerCase().includes(contactSearch.toLowerCase()))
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
      const res = await fetch("/api/contacts?limit=200")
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
    setShowNewContactForm(false)
  }

  const clearSelectedContact = () => {
    setSelectedContact(null)
    setContactSearch("")
    setShowNewContactForm(false)
  }

  const addTag = () => {
    if (tagInput.trim() && !newContactForm.tags.includes(tagInput.trim())) {
      setNewContactForm({
        ...newContactForm,
        tags: [...newContactForm.tags, tagInput.trim()],
      })
      setTagInput("")
    }
  }

  const removeTag = (tagToRemove: string) => {
    setNewContactForm({
      ...newContactForm,
      tags: newContactForm.tags.filter((tag) => tag !== tagToRemove),
    })
  }

  const getShamsiDate = (dateStr: string): string => {
    if (!dateStr) return ""
    return moment(dateStr).format('jYYYY/jMM/jDD')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      let contactId = selectedContact?.id

      if (showNewContactForm && newContactForm.name) {
        const contactRes = await fetch("/api/contacts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newContactForm),
        })

        if (!contactRes.ok) {
          const data = await contactRes.json()
          throw new Error(data.error || "Failed to create contact")
        }

        const newContact = await contactRes.json()
        contactId = newContact.id
      }

      if (!contactId) {
        throw new Error("Please select or create a contact")
      }

      let customDateTime = null
      if (formData.customDate && formData.customTime) {
        customDateTime = new Date(`${formData.customDate}T${formData.customTime}`).toISOString()
      } else if (formData.customDate) {
        customDateTime = new Date(formData.customDate).toISOString()
      }

      const payload: any = {
        contactId,
        type: formData.type,
        summary: formData.summary,
        importantInfo: formData.importantInfo || null,
        agreements: formData.agreements || null,
        outcomes: formData.outcomes || null,
        nextSteps: formData.nextSteps || null,
        createFollowUp: formData.createFollowUp,
        followUpTitle: formData.followUpTitle || null,
        followUpDueDate: formData.followUpDueDate || null,
      }

      if (customDateTime) {
        payload.customDate = customDateTime
      }

      const res = await fetch("/api/communications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to create communication")
      }

      router.push(`/dashboard/contacts/${contactId}`)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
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
          href="/dashboard/communications"
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Communications
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Log Communication</h1>
        <p className="text-gray-500 mt-2">Record details of your conversation</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 space-y-6">
        {/* Contact Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Contact *
          </label>
          
          {!showNewContactForm ? (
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
                  <button
                    type="button"
                    onClick={clearSelectedContact}
                    className="p-1 hover:bg-gray-200 rounded"
                  >
                    <X className="h-4 w-4 text-gray-400" />
                  </button>
                </div>
              ) : (
                <div>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      placeholder="Search contacts by name, company, or email..."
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
                      {filteredContacts.length > 0 ? (
                        filteredContacts.map((contact) => (
                          <button
                            key={contact.id}
                            type="button"
                            onClick={() => selectContact(contact)}
                            className="w-full flex items-center px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-0"
                          >
                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                              <span className="text-sm font-medium text-blue-600">
                                {contact.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div className="text-left flex-1">
                              <p className="text-sm font-medium text-gray-900">{contact.name}</p>
                              {contact.company && (
                                <p className="text-xs text-gray-500">{contact.company}</p>
                              )}
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-3 text-sm text-gray-500">
                          {contactSearch.trim() ? "No contacts found" : "No contacts available"}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setShowNewContactForm(true)
                          setShowContactDropdown(false)
                          setSelectedContact(null)
                        }}
                        className="w-full flex items-center px-4 py-3 text-sm text-blue-600 hover:bg-blue-50 border-t border-gray-100"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Create new contact
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="border border-blue-200 bg-blue-50 rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-blue-800">New Contact</h4>
                <button
                  type="button"
                  onClick={() => setShowNewContactForm(false)}
                  className="text-sm text-blue-600 hover:underline"
                >
                  Select existing contact
                </button>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Name *</label>
                <input
                  type="text"
                  required={showNewContactForm}
                  value={newContactForm.name}
                  onChange={(e) => setNewContactForm({ ...newContactForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                  placeholder="Full name"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={newContactForm.phoneNumber}
                    onChange={(e) => setNewContactForm({ ...newContactForm, phoneNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={newContactForm.email}
                    onChange={(e) => setNewContactForm({ ...newContactForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Company</label>
                  <input
                    type="text"
                    value={newContactForm.company}
                    onChange={(e) => setNewContactForm({ ...newContactForm, company: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Position</label>
                  <input
                    type="text"
                    value={newContactForm.position}
                    onChange={(e) => setNewContactForm({ ...newContactForm, position: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Tags</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addTag()
                      }
                    }}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-sm"
                    placeholder="Add tag"
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    className="px-3 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                {newContactForm.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {newContactForm.tags.map((tag) => (
                      <span key={tag} className="inline-flex items-center px-2 py-1 bg-white text-blue-700 text-xs rounded-full border border-blue-200">
                        {tag}
                        <button type="button" onClick={() => removeTag(tag)} className="ml-1 hover:text-blue-900">
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Communication Type */}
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

        {/* Custom Date/Time */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            When did this communication happen?
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
              <input
                type="date"
                value={formData.customDate}
                onChange={(e) => setFormData({ ...formData, customDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              {formData.customDate && (
                <p className="text-xs text-blue-600 mt-1">{getShamsiDate(formData.customDate)}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Time</label>
              <input
                type="time"
                value={formData.customTime}
                onChange={(e) => setFormData({ ...formData, customTime: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Leave empty to use current date and time
          </p>
        </div>

        {/* Summary */}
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
            placeholder="Brief summary of the discussion..."
          />
        </div>

        {/* Important Information */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Important Information
          </label>
          <textarea
            value={formData.importantInfo}
            onChange={(e) => setFormData({ ...formData, importantInfo: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Key information that needs to be remembered..."
          />
        </div>

        {/* Agreements */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Agreements Made
          </label>
          <textarea
            value={formData.agreements}
            onChange={(e) => setFormData({ ...formData, agreements: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Any agreements or commitments made..."
          />
        </div>

        {/* Outcomes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Outcomes
          </label>
          <textarea
            value={formData.outcomes}
            onChange={(e) => setFormData({ ...formData, outcomes: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Results or outcomes of the communication..."
          />
        </div>

        {/* Next Steps */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Next Steps
          </label>
          <textarea
            value={formData.nextSteps}
            onChange={(e) => setFormData({ ...formData, nextSteps: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Actions that need to be taken..."
          />
        </div>

        {/* Follow-up Creation */}
        <div className="border-t border-gray-200 pt-6">
          <label className="flex items-center mb-4">
            <input
              type="checkbox"
              checked={formData.createFollowUp}
              onChange={(e) => setFormData({ ...formData, createFollowUp: e.target.checked })}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="ml-2 text-sm font-medium text-gray-700">
              Create a follow-up reminder
            </span>
          </label>

          {formData.createFollowUp && (
            <div className="space-y-4 pl-6 border-l-2 border-blue-200">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Follow-up Title *
                </label>
                <input
                  type="text"
                  value={formData.followUpTitle}
                  onChange={(e) => setFormData({ ...formData, followUpTitle: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Send proposal, Call back, Follow up on agreement"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Due Date *
                </label>
                <input
                  type="datetime-local"
                  value={formData.followUpDueDate}
                  onChange={(e) => setFormData({ ...formData, followUpDueDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {formData.followUpDueDate && (
                  <p className="text-xs text-blue-600 mt-1">
                    {moment(formData.followUpDueDate).format('jYYYY/jMM/jDD HH:mm')}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Submit Buttons */}
        <div className="flex justify-end gap-4 pt-4">
          <Link
            href="/dashboard/communications"
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Saving..." : "Log Communication"}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function NewCommunicationPage() {
  return (
    <Suspense fallback={<div className="text-center py-12">Loading...</div>}>
      <NewCommunicationContent />
    </Suspense>
  )
}