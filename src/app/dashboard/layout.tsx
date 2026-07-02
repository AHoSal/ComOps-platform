"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
import { 
  LayoutDashboard, 
  Users, 
  MessageSquare, 
  Bell, 
  CheckSquare, 
  Library, 
  FolderOpen,
  Search,
  FileText,
  Menu,
  X,
  BookOpen,
  LogOut,
  User,
  Settings,
  ChevronDown
} from "lucide-react"
import { cn } from "@/lib/utils"
import NotificationChecker from "@/components/notification-checker"

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Contacts", href: "/dashboard/contacts", icon: Users },
  { name: "Communications", href: "/dashboard/communications", icon: MessageSquare },
  { name: "Follow-ups", href: "/dashboard/follow-ups", icon: Bell },
  { name: "Tasks", href: "/dashboard/tasks", icon: CheckSquare },
  { name: "Messages", href: "/dashboard/messages", icon: Library },
  { name: "Knowledge", href: "/dashboard/knowledge", icon: FolderOpen },
  { name: "Collections", href: "/dashboard/collections", icon: BookOpen },
  { name: "Search", href: "/dashboard/search", icon: Search },
  { name: "Reports", href: "/dashboard/reports", icon: FileText },
]

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { data: session, status } = useSession()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  const handleSignOut = async () => {
  await signOut({ 
    redirect: true,
    callbackUrl: "/login"
  })
  // const handleSignOut = async () => {
//   try {
//     await signOut({ redirect: false })
//     window.location.href = "/login"
//   } catch (error) {
//     console.error("Sign out failed:", error)
//     window.location.href = "/login"
//   }
// }
}

  return (
    <div className="min-h-screen bg-gray-50">
      <NotificationChecker />
      
      {/* Mobile sidebar toggle */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-md bg-white shadow-lg"
        >
          {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-40 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 flex flex-col",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Logo */}
        <div className="px-6 py-8">
          <Link href="/dashboard">
            <h1 className="text-2xl font-bold text-gray-900">ComOps</h1>
            <p className="text-sm text-gray-500 mt-1">Communication Platform</p>
          </Link>
        </div>
        
        {/* Navigation */}
        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors",
                  isActive
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-700 hover:bg-gray-100"
                )}
              >
                <item.icon className="mr-3 h-5 w-5" />
                {item.name}
              </Link>
            )
          })}
        </nav>

        {/* User Profile Section */}
        <div className="border-t border-gray-200">
          {/* Profile Menu Toggle */}
          <button
            onClick={() => setProfileMenuOpen(!profileMenuOpen)}
            className="w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors"
          >
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-bold text-blue-600">
                {session?.user?.name?.charAt(0)?.toUpperCase() || "U"}
              </span>
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-medium text-gray-900 truncate">
                {session?.user?.name || "User"}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {session?.user?.email || ""}
              </p>
            </div>
            <ChevronDown className={cn(
              "h-4 w-4 text-gray-400 transition-transform",
              profileMenuOpen && "transform rotate-180"
            )} />
          </button>

          {/* Profile Dropdown */}
          {profileMenuOpen && (
            <div className="px-4 pb-4 space-y-1">
              <Link
                href="/dashboard/profile"
                onClick={() => {
                  setProfileMenuOpen(false)
                  setSidebarOpen(false)
                }}
                className={cn(
                  "flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors",
                  pathname === "/dashboard/profile"
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-700 hover:bg-gray-100"
                )}
              >
                <Settings className="mr-3 h-4 w-4" />
                Profile Settings
              </Link>
              <button
                onClick={handleSignOut}
                className="flex items-center w-full px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <LogOut className="mr-3 h-4 w-4" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar for mobile */}
        <div className="lg:hidden bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <h1 className="text-lg font-semibold text-gray-900">ComOps</h1>
          <Link
            href="/dashboard/profile"
            className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center"
          >
            <span className="text-sm font-bold text-blue-600">
              {session?.user?.name?.charAt(0)?.toUpperCase() || "U"}
            </span>
          </Link>
        </div>

        <main className="min-h-screen">
          <div className="px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}