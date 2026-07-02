"use client"

import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { 
  Plus, 
  CheckSquare, 
  Square, 
  Clock,
  AlertCircle,
  Calendar,
  MessageSquare,
  Bell
} from "lucide-react"
import { useState } from "react"
import { formatDateTime } from "@/lib/utils"

interface Task {
  id: string
  title: string
  description: string | null
  dueDate: string
  reminder: string | null
  status: string
  source: string | null
  sourceType: string | null
  createdAt: string
}

async function getTasks(status?: string): Promise<Task[]> {
  const params = new URLSearchParams()
  if (status && status !== "ALL") params.set("status", status)
  const res = await fetch(`/api/tasks?${params}`)
  if (!res.ok) throw new Error("Failed to fetch tasks")
  return res.json()
}

export default function TasksPage() {
  const [statusFilter, setStatusFilter] = useState("PENDING")
  const [showNewTask, setShowNewTask] = useState(false)
  const [loading, setLoading] = useState(false)
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    dueDate: "",
    reminder: "",
  })

  const { data: tasks, isLoading, refetch } = useQuery({
    queryKey: ["tasks", statusFilter],
    queryFn: () => getTasks(statusFilter),
    refetchInterval: 30000,
  })

  const handleCreateTask = async (e: React.FormEvent) => {
  e.preventDefault()
  
  if (!newTask.title.trim()) {
    alert("Please enter a task title")
    return
  }

  setLoading(true)
  
  try {
    const payload = {
      title: newTask.title.trim(),
      description: newTask.description.trim() || null,
      dueDate: newTask.dueDate || null,
      reminder: newTask.reminder || null,
      source: "MANUAL",
      sourceType: "MANUAL",
    }

    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      const data = await res.json()
      throw new Error(data.error || "Failed to create task")
    }

    await refetch()
    setShowNewTask(false)
    setNewTask({ title: "", description: "", dueDate: "", reminder: "" })
  } catch (error) {
    console.error("Failed to create task:", error)
    alert(error instanceof Error ? error.message : "Failed to create task")
  } finally {
    setLoading(false)
  }
}
  const handleUpdateStatus = async (taskId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })

      if (res.ok) {
        refetch()
      }
    } catch (error) {
      console.error("Failed to update task:", error)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "text-yellow-600 bg-yellow-50"
      case "IN_PROGRESS":
        return "text-blue-600 bg-blue-50"
      case "COMPLETED":
        return "text-green-600 bg-green-50"
      default:
        return "text-gray-600 bg-gray-50"
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Tasks</h1>
          <p className="text-gray-500 mt-2">Manage your actionable tasks</p>
        </div>
        <button
          onClick={() => setShowNewTask(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="h-5 w-5 mr-2" />
          New Task
        </button>
      </div>

      {/* Status Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="flex gap-2">
          {["PENDING", "IN_PROGRESS", "COMPLETED", "ALL"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                statusFilter === status
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {status === "ALL" ? "All" : status.replace("_", " ").charAt(0) + status.replace("_", " ").slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* New Task Form */}
      {showNewTask && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Task</h3>
          <form onSubmit={handleCreateTask} className="space-y-4">
            <div>
              <input
                type="text"
                required
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Task title (e.g., Send contract tomorrow)"
              />
            </div>
            <div>
              <textarea
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Description (optional)"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input
                  type="datetime-local"
                  value={newTask.dueDate}
                  onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reminder</label>
                <input
                  type="datetime-local"
                  value={newTask.reminder}
                  onChange={(e) => setNewTask({ ...newTask, reminder: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowNewTask(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Creating..." : "Create Task"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tasks List */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : tasks && tasks.length > 0 ? (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div key={task.id} className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <button
                  onClick={() => handleUpdateStatus(
                    task.id,
                    task.status === "COMPLETED" ? "PENDING" : "COMPLETED"
                  )}
                  className="mt-1 flex-shrink-0"
                >
                  {task.status === "COMPLETED" ? (
                    <CheckSquare className="h-5 w-5 text-green-600" />
                  ) : (
                    <Square className="h-5 w-5 text-gray-400" />
                  )}
                </button>
                
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(task.status)}`}>
                      {task.status.replace("_", " ")}
                    </span>
                    {task.sourceType === "COMMUNICATION" && (
                      <span className="inline-flex items-center text-xs text-gray-500">
                        <MessageSquare className="h-3 w-3 mr-1" />
                        From communication
                      </span>
                    )}
                    {task.sourceType === "FOLLOW_UP" && (
                      <span className="inline-flex items-center text-xs text-gray-500">
                        <Bell className="h-3 w-3 mr-1" />
                        From follow-up
                      </span>
                    )}
                  </div>
                  
                  <h4 className={`text-gray-900 ${task.status === "COMPLETED" ? "line-through text-gray-500" : ""}`}>
                    {task.title}
                  </h4>
                  
                  {task.description && (
                    <p className="text-sm text-gray-500 mt-1">{task.description}</p>
                  )}
                  
                  <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                    {task.dueDate && (
                      <span className="flex items-center">
                        <Calendar className="h-3 w-3 mr-1" />
                        Due: {formatDateTime(task.dueDate)}
                      </span>
                    )}
                    {task.reminder && (
                      <span className="flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        Reminder: {formatDateTime(task.reminder)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {task.status !== "COMPLETED" && task.status !== "IN_PROGRESS" && (
                    <button
                      onClick={() => handleUpdateStatus(task.id, "IN_PROGRESS")}
                      className="text-xs px-3 py-1 bg-blue-50 text-blue-700 rounded hover:bg-blue-100"
                    >
                      Start
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <CheckSquare className="h-12 w-12 mx-auto text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No tasks</h3>
          <p className="mt-2 text-gray-500">
            {statusFilter === "PENDING" 
              ? "No pending tasks. Great job!"
              : "No tasks in this category."}
          </p>
          <button
            onClick={() => setShowNewTask(true)}
            className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create Task
          </button>
        </div>
      )}
    </div>
  )
}