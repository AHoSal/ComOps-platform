"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import { 
  Plus, 
  Search,
  FileText,
  User,
  Calendar,
  DollarSign,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Trash2,
  Edit,
  Filter
} from "lucide-react"
import { useState } from "react"
import { formatDate, formatDateTime } from "@/lib/utils"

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
  contact: {
    id: string
    name: string
    company: string | null
  }
}

async function getInvoices(status?: string, search?: string): Promise<Invoice[]> {
  const params = new URLSearchParams()
  if (status && status !== "ALL") params.set("status", status)
  if (search) params.set("search", search)
  const res = await fetch(`/api/invoices?${params}`)
  if (!res.ok) throw new Error("Failed to fetch invoices")
  return res.json()
}

const statusConfig: Record<string, { bg: string; text: string; icon: any; label: string }> = {
  PENDING: { bg: "bg-yellow-50", text: "text-yellow-700", icon: Clock, label: "Pending" },
  PAID: { bg: "bg-green-50", text: "text-green-700", icon: CheckCircle, label: "Paid" },
  OVERDUE: { bg: "bg-red-50", text: "text-red-700", icon: AlertCircle, label: "Overdue" },
  CANCELLED: { bg: "bg-gray-50", text: "text-gray-700", icon: XCircle, label: "Cancelled" },
}

export default function InvoicesPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("ALL")
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null)

  const { data: invoices, isLoading, refetch } = useQuery({
    queryKey: ["invoices", statusFilter, search],
    queryFn: () => getInvoices(statusFilter, search),
  })

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/invoices/${id}`, { method: "DELETE" })
      if (res.ok) {
        refetch()
        setShowDeleteModal(null)
      }
    } catch (error) {
      console.error("Failed to delete invoice:", error)
    }
  }

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await fetch(`/api/invoices/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      refetch()
    } catch (error) {
      console.error("Failed to update invoice status:", error)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Invoices</h1>
          <p className="text-gray-500 mt-2">Manage invoices for your contacts</p>
        </div>
        <Link
          href="/dashboard/invoices/new"
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="h-5 w-5 mr-2" />
          New Invoice
        </Link>
      </div>

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Invoice</h3>
            <p className="text-gray-600 mb-6">Are you sure you want to delete this invoice?</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowDeleteModal(null)} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={() => handleDelete(showDeleteModal)} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filter */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search invoices..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex gap-2">
            {["ALL", "PENDING", "PAID", "OVERDUE", "CANCELLED"].map((status) => (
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
      </div>

      {/* Invoices List */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : invoices && invoices.length > 0 ? (
        <div className="space-y-4">
          {invoices.map((invoice) => {
            const status = statusConfig[invoice.status] || statusConfig.PENDING
            const StatusIcon = status.icon

            return (
              <div key={invoice.id} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <FileText className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-lg font-semibold text-gray-900">{invoice.title}</h3>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.bg} ${status.text}`}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {status.label}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-500 mt-2">
                        <Link href={`/dashboard/contacts/${invoice.contact.id}`} className="flex items-center text-blue-600 hover:underline">
                          <User className="h-4 w-4 mr-1" />
                          {invoice.contact.name}
                        </Link>
                        {invoice.contact.company && (
                          <span>{invoice.contact.company}</span>
                        )}
                        <span className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {formatDate(invoice.invoiceDate)}
                        </span>
                        {invoice.amount && (
                          <span className="flex items-center font-medium">
                            <DollarSign className="h-4 w-4 mr-1" />
                            {invoice.amount.toLocaleString()}
                          </span>
                        )}
                      </div>

                      {invoice.description && (
                        <p className="text-sm text-gray-600 mt-2">{invoice.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={invoice.status}
                      onChange={(e) => handleStatusChange(invoice.id, e.target.value)}
                      className="text-xs border border-gray-300 rounded-lg px-2 py-1 focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="PENDING">Pending</option>
                      <option value="PAID">Paid</option>
                      <option value="OVERDUE">Overdue</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                    <Link
                      href={`/dashboard/invoices/${invoice.id}/edit`}
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                    >
                      <Edit className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => setShowDeleteModal(invoice.id)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <FileText className="h-12 w-12 mx-auto text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No invoices yet</h3>
          <p className="mt-2 text-gray-500">Start managing invoices for your contacts.</p>
          <Link
            href="/dashboard/invoices/new"
            className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create First Invoice
          </Link>
        </div>
      )}
    </div>
  )
}