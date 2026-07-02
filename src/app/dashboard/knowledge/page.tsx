"use client"

import { useQuery } from "@tanstack/react-query"
import { 
  Upload, 
  Search, 
  Image, 
  FileText, 
  Tag,
  FolderOpen,
  Eye,
  Trash2,
  Plus
} from "lucide-react"
import { useState, useRef } from "react"
import { formatDate } from "@/lib/utils"

interface KnowledgeItem {
  id: string
  title: string
  type: string
  url: string
  ocrText: string | null
  metadata: string
  notes: string | null
  collectionId: string | null
  collection: { id: string; name: string } | null
  createdAt: string
}

interface KnowledgeCollection {
  id: string
  name: string
  description: string | null
  _count: { items: number }
}

async function getKnowledgeItems(): Promise<KnowledgeItem[]> {
  const res = await fetch("/api/knowledge")
  if (!res.ok) throw new Error("Failed to fetch knowledge items")
  return res.json()
}

async function getCollections(): Promise<KnowledgeCollection[]> {
  const res = await fetch("/api/collections")
  if (!res.ok) throw new Error("Failed to fetch collections")
  return res.json()
}

export default function KnowledgePage() {
  const [search, setSearch] = useState("")
  const [uploading, setUploading] = useState(false)
  const [selectedCollection, setSelectedCollection] = useState<string>("")
  const [newCollectionName, setNewCollectionName] = useState("")
  const [showNewCollection, setShowNewCollection] = useState(false)
  const [viewingItem, setViewingItem] = useState<KnowledgeItem | null>(null)
  const [editingItem, setEditingItem] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { data: items, isLoading, refetch: refetchItems } = useQuery({
    queryKey: ["knowledge-items"],
    queryFn: getKnowledgeItems,
  })

  const { data: collections, refetch: refetchCollections } = useQuery({
    queryKey: ["collections"],
    queryFn: getCollections,
  })

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    const formData = new FormData()
    
    for (let i = 0; i < files.length; i++) {
      formData.append("files", files[i])
    }
    
    if (selectedCollection) {
      formData.append("collectionId", selectedCollection)
    }

    try {
      const res = await fetch("/api/knowledge/upload", {
        method: "POST",
        body: formData,
      })

      if (res.ok) {
        refetchItems()
        refetchCollections()
        if (fileInputRef.current) {
          fileInputRef.current.value = ""
        }
      }
    } catch (error) {
      console.error("Upload failed:", error)
    } finally {
      setUploading(false)
    }
  }

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) return

    try {
      const res = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCollectionName }),
      })

      if (res.ok) {
        const collection = await res.json()
        setSelectedCollection(collection.id)
        setNewCollectionName("")
        setShowNewCollection(false)
        refetchCollections()
      }
    } catch (error) {
      console.error("Failed to create collection:", error)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this item?")) return
    try {
      await fetch(`/api/knowledge/${id}`, { method: "DELETE" })
      refetchItems()
    } catch (error) {
      console.error("Failed to delete item:", error)
    }
  }

  const handleAssignCollection = async (itemId: string, collectionId: string) => {
    try {
      const res = await fetch(`/api/knowledge/${itemId}/assign`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectionId }),
      })
      
      if (res.ok) {
        refetchItems()
        refetchCollections()
        setEditingItem(null)
      }
    } catch (error) {
      console.error("Failed to assign collection:", error)
    }
  }

  const filteredItems = items?.filter(item =>
    item.title.toLowerCase().includes(search.toLowerCase()) ||
    (item.ocrText && item.ocrText.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Knowledge Library</h1>
          <p className="text-gray-500 mt-2">Store and search documents, images, and materials</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowNewCollection(true)}
            className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            <FolderOpen className="h-5 w-5 mr-2" />
            New Collection
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <Upload className="h-5 w-5 mr-2" />
            {uploading ? "Uploading..." : "Upload Files"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.doc,.docx"
            onChange={handleUpload}
            className="hidden"
          />
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by text in images and documents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={selectedCollection}
            onChange={(e) => setSelectedCollection(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Collections</option>
            {collections?.map((col) => (
              <option key={col.id} value={col.id}>
                {col.name} ({col._count.items})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* New Collection Modal */}
      {showNewCollection && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create Collection</h3>
          <div className="flex gap-3">
            <input
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Collection name (e.g., Property A, Customer X)"
            />
            <button
              onClick={handleCreateCollection}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Create
            </button>
            <button
              onClick={() => setShowNewCollection(false)}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Knowledge Items Grid */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : filteredItems && filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
            <div key={item.id} className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              <div className="aspect-video bg-gray-100 relative">
                {item.type === "IMAGE" || item.type === "SCREENSHOT" ? (
                  <img
                    src={item.url}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <FileText className="h-12 w-12 text-gray-400" />
                  </div>
                )}
                <button
                  onClick={() => setViewingItem(item)}
                  className="absolute top-2 right-2 p-2 bg-white rounded-lg shadow hover:bg-gray-50"
                >
                  <Eye className="h-4 w-4" />
                </button>
              </div>

              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-medium text-gray-900 truncate">{item.title}</h3>
                    <span className="text-xs text-gray-500">
                      {item.type} · {formatDate(item.createdAt)}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1 text-gray-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {item.ocrText && (
                  <div className="mt-3 p-3 bg-yellow-50 rounded-lg">
                    <p className="text-xs font-medium text-yellow-800 mb-1">OCR Extracted Text:</p>
                    <p className="text-xs text-yellow-700 line-clamp-2">{item.ocrText}</p>
                  </div>
                )}

                {/* Collection assignment for uncategorized items */}
                {!item.collection ? (
                  <div className="mt-3">
                    {editingItem === item.id ? (
                      <select
                        className="w-full text-xs px-2 py-1 border border-gray-300 rounded"
                        onChange={(e) => {
                          if (e.target.value) {
                            handleAssignCollection(item.id, e.target.value)
                          }
                        }}
                        defaultValue=""
                      >
                        <option value="">Select collection...</option>
                        {collections?.map((col) => (
                          <option key={col.id} value={col.id}>{col.name}</option>
                        ))}
                      </select>
                    ) : (
                      <button
                        onClick={() => setEditingItem(item.id)}
                        className="text-xs text-blue-600 hover:underline"
                      >
                        + Assign to collection
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 flex items-center text-xs text-gray-500">
                    <FolderOpen className="h-3 w-3 mr-1" />
                    {item.collection.name}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <Image className="h-12 w-12 mx-auto text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">Knowledge Library is empty</h3>
          <p className="mt-2 text-gray-500">
            Upload photos, screenshots, documents, brochures, and more.
          </p>
        </div>
      )}

      {/* View Item Modal */}
      {viewingItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">{viewingItem.title}</h2>
                <button
                  onClick={() => setViewingItem(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  ✕
                </button>
              </div>
              
              {(viewingItem.type === "IMAGE" || viewingItem.type === "SCREENSHOT") && (
                <img
                  src={viewingItem.url}
                  alt={viewingItem.title}
                  className="w-full rounded-lg mb-6"
                />
              )}

              {viewingItem.ocrText && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                  <h3 className="text-sm font-medium text-yellow-800 mb-2">OCR Extracted Text:</h3>
                  <p className="text-sm text-yellow-700 whitespace-pre-wrap">{viewingItem.ocrText}</p>
                </div>
              )}

              {viewingItem.notes && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <h3 className="text-sm font-medium text-blue-800 mb-2">Notes:</h3>
                  <p className="text-sm text-blue-700">{viewingItem.notes}</p>
                </div>
              )}

              <div className="text-xs text-gray-400">
                Uploaded {formatDate(viewingItem.createdAt)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}