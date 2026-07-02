"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { 
  FolderOpen, 
  Plus, 
  Image,
  FileText,
  Tag
} from "lucide-react"
import { useState } from "react"

interface Collection {
  id: string
  name: string
  description: string | null
  tags: string
  category: string | null
  createdAt: string
  items: {
    id: string
    title: string
    type: string
    url: string
  }[]
  _count: {
    items: number
  }
}

async function getCollections(): Promise<Collection[]> {
  const res = await fetch("/api/collections?include=items")
  if (!res.ok) throw new Error("Failed to fetch collections")
  return res.json()
}

export default function CollectionsPage() {
  const [showNewCollection, setShowNewCollection] = useState(false)
  const [newCollection, setNewCollection] = useState({
    name: "",
    description: "",
    category: "",
    tags: [] as string[],
  })
  const [tagInput, setTagInput] = useState("")

  const { data: collections, isLoading, refetch } = useQuery({
    queryKey: ["collections-full"],
    queryFn: getCollections,
  })

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCollection),
      })

      if (res.ok) {
        refetch()
        setShowNewCollection(false)
        setNewCollection({ name: "", description: "", category: "", tags: [] })
      }
    } catch (error) {
      console.error("Failed to create collection:", error)
    }
  }

  const addTag = () => {
    if (tagInput.trim() && !newCollection.tags.includes(tagInput.trim())) {
      setNewCollection({
        ...newCollection,
        tags: [...newCollection.tags, tagInput.trim()],
      })
      setTagInput("")
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Collections</h1>
          <p className="text-gray-500 mt-2">Organize your knowledge items into collections</p>
        </div>
        <button
          onClick={() => setShowNewCollection(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="h-5 w-5 mr-2" />
          New Collection
        </button>
      </div>

      {/* New Collection Form */}
      {showNewCollection && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Collection</h3>
          <form onSubmit={handleCreateCollection} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                <input
                  type="text"
                  required
                  value={newCollection.name}
                  onChange={(e) => setNewCollection({ ...newCollection, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Property A, Customer X"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <input
                  type="text"
                  value={newCollection.category}
                  onChange={(e) => setNewCollection({ ...newCollection, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Properties, Customers"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={newCollection.description}
                onChange={(e) => setNewCollection({ ...newCollection, description: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="What is this collection about?"
              />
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
              {newCollection.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {newCollection.tags.map((tag) => (
                    <span key={tag} className="inline-flex items-center px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowNewCollection(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create Collection
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Collections Grid */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : collections && collections.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {collections.map((collection) => (
            <Link
              key={collection.id}
              href={`/dashboard/knowledge?collection=${collection.id}`}
              className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <FolderOpen className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{collection.name}</h3>
                    {collection.category && (
                      <span className="text-xs text-gray-500">{collection.category}</span>
                    )}
                  </div>
                </div>
                <span className="text-sm font-medium text-gray-500">
                  {collection._count.items} items
                </span>
              </div>

              {collection.description && (
                <p className="text-sm text-gray-600 mb-4">{collection.description}</p>
              )}

              {/* Preview of items */}
              {collection.items && collection.items.length > 0 && (
                <div className="grid grid-cols-4 gap-2 mb-4">
                  {collection.items.slice(0, 4).map((item) => (
                    <div key={item.id} className="aspect-square bg-gray-100 rounded overflow-hidden">
                      {item.type === "IMAGE" || item.type === "SCREENSHOT" ? (
                        <img
                          src={item.url}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FileText className="h-6 w-6 text-gray-400" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center text-sm text-blue-600 hover:underline">
                View Collection →
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <FolderOpen className="h-12 w-12 mx-auto text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No collections yet</h3>
          <p className="mt-2 text-gray-500">
            Create collections to organize your images, documents, and materials.
          </p>
          <button
            onClick={() => setShowNewCollection(true)}
            className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create First Collection
          </button>
        </div>
      )}
    </div>
  )
}