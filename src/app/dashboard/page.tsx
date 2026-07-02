"use client"

import { useQuery } from "@tanstack/react-query"
import { 
  Users, 
  MessageSquare, 
  Bell, 
  CheckSquare,
  AlertCircle,
  Plus,
  Search
} from "lucide-react"
import Link from "next/link"

interface DashboardStats {
  totalContacts: number
  recentCommunications: number
  pendingFollowUps: number
  activeTasks: number
  overdueItems: number
}

interface RecentActivity {
  id: string
  type: string
  description: string
  contactName: string
  date: string
}

async function getDashboardStats(): Promise<DashboardStats> {
  const res = await fetch("/api/dashboard/stats")
  if (!res.ok) throw new Error("Failed to fetch stats")
  return res.json()
}

async function getRecentActivity(): Promise<RecentActivity[]> {
  const res = await fetch("/api/dashboard/recent-activity")
  if (!res.ok) throw new Error("Failed to fetch activity")
  return res.json()
}

export default function DashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: getDashboardStats,
    refetchInterval: 30000,
  })

  const { data: activities } = useQuery({
    queryKey: ["recent-activity"],
    queryFn: getRecentActivity,
  })

  const cards = [
    {
      title: "Total Contacts",
      value: stats?.totalContacts || 0,
      icon: Users,
      href: "/dashboard/contacts",
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      title: "Recent Comms",
      value: stats?.recentCommunications || 0,
      icon: MessageSquare,
      href: "/dashboard/communications",
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      title: "Follow-ups",
      value: stats?.pendingFollowUps || 0,
      icon: Bell,
      href: "/dashboard/follow-ups",
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
    },
    {
      title: "Active Tasks",
      value: stats?.activeTasks || 0,
      icon: CheckSquare,
      href: "/dashboard/tasks",
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    },
  ]

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-2">Your communication command center</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {cards.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{card.title}</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {isLoading ? "..." : card.value}
                </p>
              </div>
              <div className={`${card.bgColor} p-3 rounded-lg`}>
                <card.icon className={`h-6 w-6 ${card.color}`} />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Overdue Alert */}
      {stats?.overdueItems && stats.overdueItems > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 mb-8">
          <div className="flex items-center">
            <AlertCircle className="h-6 w-6 text-red-600 mr-3" />
            <div>
              <h3 className="text-lg font-semibold text-red-800">
                Attention Required
              </h3>
              <p className="text-red-600">
                You have {stats.overdueItems} overdue follow-up(s)
              </p>
            </div>
            <Link
              href="/dashboard/follow-ups"
              className="ml-auto bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
            >
              View All
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <Link
              href="/dashboard/contacts/new"
              className="p-4 border-2 border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-all text-center"
            >
              <Plus className="h-8 w-8 mx-auto mb-2 text-blue-600" />
              <span className="text-sm font-medium">Add Contact</span>
            </Link>
            <Link
              href="/dashboard/communications/new"
              className="p-4 border-2 border-gray-200 rounded-lg hover:border-green-300 hover:bg-green-50 transition-all text-center"
            >
              <MessageSquare className="h-8 w-8 mx-auto mb-2 text-green-600" />
              <span className="text-sm font-medium">Log Communication</span>
            </Link>
            <Link
              href="/dashboard/follow-ups/new"
              className="p-4 border-2 border-gray-200 rounded-lg hover:border-yellow-300 hover:bg-yellow-50 transition-all text-center"
            >
              <Bell className="h-8 w-8 mx-auto mb-2 text-yellow-600" />
              <span className="text-sm font-medium">Set Reminder</span>
            </Link>
            <Link
              href="/dashboard/search"
              className="p-4 border-2 border-gray-200 rounded-lg hover:border-purple-300 hover:bg-purple-50 transition-all text-center"
            >
              <Search className="h-8 w-8 mx-auto mb-2 text-purple-600" />
              <span className="text-sm font-medium">Search</span>
            </Link>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Recent Activity
          </h2>
          {activities && activities.length > 0 ? (
            <div className="space-y-4">
              {activities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex-shrink-0 mt-1">
                    {activity.type === 'COMMUNICATION' && (
                      <MessageSquare className="h-5 w-5 text-green-500" />
                    )}
                    {activity.type === 'FOLLOW_UP' && (
                      <Bell className="h-5 w-5 text-yellow-500" />
                    )}
                    {activity.type === 'CONTACT' && (
                      <Users className="h-5 w-5 text-blue-500" />
                    )}
                  </div>
                  <div className="ml-3 flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {activity.description}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {activity.contactName} · {new Date(activity.date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">
              No recent activity
            </p>
          )}
        </div>
      </div>
    </div>
  )
}