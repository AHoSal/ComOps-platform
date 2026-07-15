"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter, useParams } from "next/navigation"
import { ArrowLeft, Upload, Trash2 } from "lucide-react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import moment from "moment-jalaali"

interface Invoice {
  id: string
  contactId: string
  title: string
  description: string | null
  amount: number | null
  invoiceDate: string
  fileUrl: string | null
  fileType: string | null
  notes: string | null
  status: string
  contact: {
    id: string
    name: string
  }
}

async function getInvoice(id: string): Promise<Invoice> {
  const res = await fetch(`/api/invoices/${id}`)
  if (!res.ok) throw new Error("Failed to fetch invoice")
  return res.json()
}

export default function EditInvoicePage() {
  const router = useRouter()
  const params = useParams()
  const invoiceId = params.id as string
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { data: invoice, isLoading } = useQuery({
    queryKey: ["invoice", invoiceId],
    queryFn: () => getInvoice(invoiceId),
  })

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    amount: "",
    invoiceDate: "",
    notes: "",
    status: "PENDING",
  })
  const [file, setFile] = useState<File | null>(null)
  const [keepExistingFile, setKeepExistingFile] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (invoice) {
      const date = new Date(invoice.invoiceDate)
      const dateStr = date.toISOString().split('T')[0]
      
      setFormData({
        title: invoice.title,
        description: invoice.description || "",
        amount: invoice.amount?.toString() || "",
        invoiceDate: dateStr,
        notes: invoice.notes || "",
        status: invoice.status,
      })
    }
  }, [invoice])

  const getShamsiDate = (dateStr: string): string => {
    if (!dateStr) return ""
    return moment(dateStr).format('jYYYY/jMM/jDD')
  }

  const handleDelete = async () => {
    if (!confirm("Delete this invoice? This action cannot be undone.")) return
    
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, { method: "DELETE" })
      if (res.ok) {
        router.push("/dashboard/invoices")
        router.refresh()
      }
    } catch (error) {
      console.error("Failed to delete invoice:", error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      let fileUrl = invoice?.fileUrl || null
      let fileType = invoice?.fileType || null

      if (file && !keepExistingFile) {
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

      if (!keepExistingFile && !file) {
        fileUrl = null
        fileType = null
      }

      const payload = {
        ...formData,
        fileUrl,
        fileType,
      }

      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to update invoice")
      }

      router.push("/dashboard/invoices")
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

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <Link href="/dashboard/invoices" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Invoices
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Edit Invoice</h1>
            <p className="text-gray-500 mt-2">For {invoice?.contact.name}</p>
          </div>
          <button
            type="button"
            onClick={handleDelete}
            className="flex items-center px-4 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 space-y-6">
        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Title *</label>
          <input
            type="text"
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
          <label className="block text-sm font-medium text-gray-700 mb-1">Invoice File</label>
          {invoice?.fileUrl && keepExistingFile && (
            <div className="mb-2 p-3 bg-gray-50 rounded-lg flex items-center justify-between">
              <div className="flex items-center">
                <FileIcon className="h-5 w-5 text-blue-600 mr-2" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Current file</p>
                  <a 
                    href={invoice.fileUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:underline"
                  >
                    View file
                  </a>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setKeepExistingFile(false)}
                className="text-xs text-red-600 hover:underline"
              >
                Remove
              </button>
            </div>
          )}
          
          {!keepExistingFile && (
            <div>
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
                {file ? file.name : "Choose new file"}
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
              <button
                type="button"
                onClick={() => { setKeepExistingFile(true); setFile(null) }}
                className="ml-2 text-xs text-blue-600 hover:underline"
              >
                Keep existing file
              </button>
            </div>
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
          />
        </div>

        <div className="flex justify-between gap-4 pt-4">
          <button
            type="button"
            onClick={handleDelete}
            className="px-6 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50 flex items-center"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Invoice
          </button>
          <div className="flex gap-4">
            <Link href="/dashboard/invoices" className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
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
        </div>
      </form>
    </div>
  )
}

// Simple file icon component
function FileIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
    </svg>
  )
}