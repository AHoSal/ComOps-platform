"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { 
  ArrowLeft, 
  Phone, 
  Mail, 
  Building2, 
  Tag,
  MessageSquare,
  Bell,
  Clock,
  Edit,
  Plus,
  FileText,
  Calendar,
  Trash2,
  Pencil,
  Users,
  ChevronDown,
  DollarSign,
  CheckCircle,
  AlertCircle,
  XCircle,
  Eye
} from "lucide-react"
import { formatDate, formatDateTime } from "@/lib/utils"
import { useState, useRef, useEffect } from "react"
import moment from "moment-jalaali"

interface Communication {
  id: string
  type: string
  summary: string
  importantInfo: string | null
  agreements: string | null
  outcomes: string | null
  nextSteps: string | null
  createdAt: string
}

interface FollowUp {
  id: string
  title: string
  status: string
  dueDate: string
  outcome: string | null
}

interface Invoice {
  id: string
  title: string
  description: string | null
  amount: number | null
  invoiceDate: string
  fileUrl: string | null
  fileType: string | null
  notes: string | null
  status: string
  createdAt: string
}

interface ContactDetail {
  id: string
  name: string
  phoneNumber: string | null
  email: string | null
  company: string | null
  position: string | null
  tags: string
  notes: string | null
  createdAt: string
  communications: Communication[]
  followUps: FollowUp[]
  invoices: Invoice[]
}

async function getContact(id: string): Promise<ContactDetail> {
  const res = await fetch(`/api/contacts/${id}`)
  if (!res.ok) throw new Error("Failed to fetch contact")
  return res.json()
}

const communicationTypeColors: Record<string, { bg: string; text: string; label: string }> = {
  CALL: { bg: "bg-blue-50", text: "text-blue-700", label: "Call" },
  MESSAGE: { bg: "bg-green-50", text: "text-green-700", label: "Message" },
  MEETING: { bg: "bg-purple-50", text: "text-purple-700", label: "Meeting" },
  EMAIL: { bg: "bg-yellow-50", text: "text-yellow-700", label: "Email" },
  NOTE: { bg: "bg-gray-50", text: "text-gray-700", label: "Note" },
}

const invoiceStatusConfig: Record<string, { bg: string; text: string; icon: any; label: string }> = {
  PENDING: { bg: "bg-yellow-50", text: "text-yellow-700", icon: Clock, label: "Pending" },
  PAID: { bg: "bg-green-50", text: "text-green-700", icon: CheckCircle, label: "Paid" },
  OVERDUE: { bg: "bg-red-50", text: "text-red-700", icon: AlertCircle, label: "Overdue" },
  CANCELLED: { bg: "bg-gray-50", text: "text-gray-700", icon: XCircle, label: "Cancelled" },
}

export default function ContactDetailPage() {
  const params = useParams()
  const router = useRouter()
  const queryClient = useQueryClient()
  const contactId = params.id as string
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showCommDropdown, setShowCommDropdown] = useState(false)
  const [activeTab, setActiveTab] = useState<"timeline" | "invoices">("timeline")
  const commDropdownRef = useRef<HTMLDivElement>(null)

  const { data: contact, isLoading, refetch } = useQuery({
    queryKey: ["contact", contactId],
    queryFn: () => getContact(contactId),
  })

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (commDropdownRef.current && !commDropdownRef.current.contains(event.target as Node)) {
        setShowCommDropdown(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const parseTags = (tags: string): string[] => {
    try {
      return JSON.parse(tags)
    } catch {
      return []
    }
  }

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/contacts/${contactId}`, { method: "DELETE" })
      if (res.ok) {
        queryClient.invalidateQueries({ queryKey: ["contacts"] })
        router.push("/dashboard/contacts")
        router.refresh()
      }
    } catch (error) {
      console.error("Failed to delete contact:", error)
    }
  }

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-500">Loading contact...</p>
      </div>
    )
  }

  if (!contact) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900">Contact not found</h3>
        <Link href="/dashboard/contacts" className="mt-4 text-blue-600 hover:underline">
          Back to contacts
        </Link>
      </div>
    )
  }

  const timelineItems = [
    ...contact.communications.map((comm) => ({
      id: comm.id,
      type: "communication" as const,
      date: comm.createdAt,
      content: comm,
    })),
    ...contact.followUps.map((fu) => ({
      id: fu.id,
      type: "followup" as const,
      date: fu.dueDate,
      content: fu,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const sortedInvoices = [...contact.invoices].sort(
    (a, b) => new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime()
  )

  return (
    <div>
      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Contact</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete {contact.name}? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowDeleteModal(false)} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={handleDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <Link href="/dashboard/contacts" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Contacts
        </Link>
        
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{contact.name}</h1>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
              {contact.company && (
                <span className="flex items-center">
                  <Building2 className="h-4 w-4 mr-1" />
                  {contact.company}
                  {contact.position && ` · ${contact.position}`}
                </span>
              )}
              {contact.email && (
                <span className="flex items-center">
                  <Mail className="h-4 w-4 mr-1" />
                  {contact.email}
                </span>
              )}
              {contact.phoneNumber && (
                <span className="flex items-center">
                  <Phone className="h-4 w-4 mr-1" />
                  {contact.phoneNumber}
                </span>
              )}
            </div>
          </div>
          
          <div className="flex gap-3">
            <div className="relative" ref={commDropdownRef}>
              <button
                onClick={() => setShowCommDropdown(!showCommDropdown)}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus className="h-5 w-5 mr-2" />
                Log Communication
                <ChevronDown className="h-4 w-4 ml-2" />
              </button>
              {showCommDropdown && (
                <div className="absolute right-0 mt-1 w-72 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
                  <Link
                    href={`/dashboard/communications/new?contactId=${contact.id}`}
                    onClick={() => setShowCommDropdown(false)}
                    className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded-t-lg border-b border-gray-100"
                  >
                    <MessageSquare className="h-4 w-4 mr-3 text-blue-600" />
                    <div>
                      <p className="font-medium">Log for {contact.name}</p>
                      <p className="text-xs text-gray-500">Record a communication with this contact</p>
                    </div>
                  </Link>
                  <Link
                    href={`/dashboard/communications/new?contactId=new`}
                    onClick={() => setShowCommDropdown(false)}
                    className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded-b-lg"
                  >
                    <Users className="h-4 w-4 mr-3 text-green-600" />
                    <div>
                      <p className="font-medium">Log for New Contact</p>
                      <p className="text-xs text-gray-500">Create a new contact and log a communication</p>
                    </div>
                  </Link>
                </div>
              )}
            </div>
            <Link
              href={`/dashboard/contacts/${contact.id}/edit`}
              className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              <Edit className="h-5 w-5 mr-2" />
              Edit
            </Link>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="flex items-center px-4 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50"
            >
              <Trash2 className="h-5 w-5 mr-2" />
              Delete
            </button>
          </div>
        </div>

        {contact.tags && parseTags(contact.tags).length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {parseTags(contact.tags).map((tag: string, index: number) => (
              <span key={index} className="inline-flex items-center px-2 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full">
                <Tag className="h-3 w-3 mr-1" />
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content with Tabs */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm">
            {/* Tabs */}
            <div className="border-b border-gray-200">
              <div className="flex">
                <button
                  onClick={() => setActiveTab("timeline")}
                  className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === "timeline"
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <Clock className="h-4 w-4 inline mr-2" />
                  Communication Timeline
                </button>
                <button
                  onClick={() => setActiveTab("invoices")}
                  className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === "invoices"
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <DollarSign className="h-4 w-4 inline mr-2" />
                  Invoices
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div className="p-6">
              {activeTab === "timeline" ? (
                /* Communication Timeline */
                timelineItems.length > 0 ? (
                  <div className="relative">
                    <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
                    <div className="space-y-6">
                      {timelineItems.map((item) => (
                        <div key={item.id} className="relative pl-12">
                          <div className={`absolute left-2.5 top-2 w-3 h-3 rounded-full border-2 border-white ${
                            item.type === "communication" ? "bg-blue-500" : "bg-yellow-500"
                          }`}></div>
                          
                          {item.type === "communication" ? (
                            <div className="bg-gray-50 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                                    communicationTypeColors[item.content.type]?.bg
                                  } ${communicationTypeColors[item.content.type]?.text}`}>
                                    {communicationTypeColors[item.content.type]?.label || item.content.type}
                                  </span>
                                  <Link href={`/dashboard/communications/${item.content.id}/edit`} className="text-xs text-blue-600 hover:underline flex items-center">
                                    <Pencil className="h-3 w-3 mr-1" />
                                    Edit
                                  </Link>
                                  <button
                                    onClick={async () => {
                                      if (confirm("Delete this communication?")) {
                                        await fetch(`/api/communications/${item.content.id}`, { method: "DELETE" })
                                        refetch()
                                      }
                                    }}
                                    className="text-xs text-red-600 hover:underline flex items-center"
                                  >
                                    <Trash2 className="h-3 w-3 mr-1" />
                                    Delete
                                  </button>
                                </div>
                                <span className="text-xs text-gray-400">{formatDateTime(item.date)}</span>
                              </div>
                              <h3 className="font-medium text-gray-900 mb-2">{item.content.summary}</h3>
                              {item.content.importantInfo && (
                                <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                                  <p className="text-sm font-medium text-yellow-800">Important Information:</p>
                                  <p className="text-sm text-yellow-700 mt-1">{item.content.importantInfo}</p>
                                </div>
                              )}
                              {item.content.outcomes && (
                                <div className="mt-3">
                                  <p className="text-sm font-medium text-gray-700">Outcomes:</p>
                                  <p className="text-sm text-gray-600">{item.content.outcomes}</p>
                                </div>
                              )}
                              {item.content.nextSteps && (
                                <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                  <p className="text-sm font-medium text-blue-800">Next Steps:</p>
                                  <p className="text-sm text-blue-700 mt-1">{item.content.nextSteps}</p>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
                              <div className="flex items-center justify-between mb-2">
                                <span className="inline-flex items-center px-3 py-1 bg-yellow-100 text-yellow-700 text-xs font-medium rounded-full">
                                  <Bell className="h-3 w-3 mr-1" />
                                  Follow-up
                                </span>
                                <span className={`text-xs font-medium ${
                                  item.content.status === "COMPLETED" ? "text-green-600" : "text-yellow-600"
                                }`}>
                                  {item.content.status}
                                </span>
                              </div>
                              <h4 className="font-medium text-gray-900">{item.content.title}</h4>
                              <div className="flex items-center mt-2 text-sm text-gray-500">
                                <Calendar className="h-4 w-4 mr-1" />
                                Due: {formatDateTime(item.date)}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <MessageSquare className="h-12 w-12 mx-auto text-gray-400" />
                    <h3 className="mt-4 text-lg font-medium text-gray-900">No communications yet</h3>
                    <p className="mt-2 text-gray-500">Start logging your communications with {contact.name}.</p>
                  </div>
                )
              ) : (
                /* Invoices Timeline */
                sortedInvoices.length > 0 ? (
                  <div className="relative">
                    <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
                    <div className="space-y-6">
                      {sortedInvoices.map((invoice) => {
                        const status = invoiceStatusConfig[invoice.status] || invoiceStatusConfig.PENDING
                        const StatusIcon = status.icon
                        return (
                          <div key={invoice.id} className="relative pl-12">
                            <div className="absolute left-2.5 top-2 w-3 h-3 rounded-full border-2 border-white bg-blue-500"></div>
                            <div className="bg-gray-50 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${status.bg} ${status.text}`}>
                                    <StatusIcon className="h-3 w-3 mr-1" />
                                    {status.label}
                                  </span>
                                  <Link href={`/dashboard/invoices/${invoice.id}/edit`} className="text-xs text-blue-600 hover:underline flex items-center">
                                    <Pencil className="h-3 w-3 mr-1" />
                                    Edit
                                  </Link>
                                </div>
                                <span className="text-xs text-gray-400">{formatDate(invoice.invoiceDate)}</span>
                              </div>
                              <h3 className="font-medium text-gray-900">{invoice.title}</h3>
                              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                                {invoice.amount && (
                                  <span className="flex items-center font-medium text-gray-700">
                                    <DollarSign className="h-4 w-4 mr-1" />
                                    {invoice.amount.toLocaleString()}
                                  </span>
                                )}
                                <span className="text-xs">{formatDate(invoice.invoiceDate)}</span>
                              </div>
                              {invoice.description && (
                                <p className="text-sm text-gray-600 mt-2">{invoice.description}</p>
                              )}
                              {invoice.fileUrl && (
                                <a
                                  href={invoice.fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-2 inline-flex items-center text-xs text-blue-600 hover:underline"
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  View file
                                </a>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <DollarSign className="h-12 w-12 mx-auto text-gray-400" />
                    <h3 className="mt-4 text-lg font-medium text-gray-900">No invoices yet</h3>
                    <p className="mt-2 text-gray-500">Start adding invoices for {contact.name}.</p>
                    <Link
                      href={`/dashboard/invoices/new?contactId=${contact.id}`}
                      className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      <Plus className="h-5 w-5 mr-2" />
                      Add Invoice
                    </Link>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {contact.notes && (
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Notes
              </h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{contact.notes}</p>
            </div>
          )}

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <Link
                href={`/dashboard/communications/new?contactId=${contact.id}`}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100"
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Log Communication
              </Link>
              <Link
                href={`/dashboard/follow-ups/new?contactId=${contact.id}`}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100"
              >
                <Bell className="h-4 w-4 mr-2" />
                Set Follow-up
              </Link>
              <Link
                href={`/dashboard/invoices/new?contactId=${contact.id}`}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100"
              >
                <DollarSign className="h-4 w-4 mr-2" />
                Add Invoice
              </Link>
            </div>
          </div>

          {contact.followUps.filter(fu => fu.status === "PENDING").length > 0 && (
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                <Bell className="h-5 w-5 mr-2 text-yellow-500" />
                Pending Follow-ups
              </h3>
              <div className="space-y-3">
                {contact.followUps.filter(fu => fu.status === "PENDING").map(fu => (
                  <div key={fu.id} className="p-3 bg-yellow-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-900">{fu.title}</p>
                    <p className="text-xs text-gray-500 mt-1">Due: {formatDateTime(fu.dueDate)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}