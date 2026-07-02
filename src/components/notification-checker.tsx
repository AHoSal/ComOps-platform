"use client"

import { useEffect } from "react"
import { useQuery } from "@tanstack/react-query"

interface FollowUp {
  id: string
  title: string
  dueDate: string
  contact: {
    name: string
  }
}

async function getDueFollowUps(): Promise<FollowUp[]> {
  const res = await fetch("/api/follow-ups?status=PENDING")
  if (!res.ok) return []
  const followUps = await res.json()
  
  // Filter follow-ups due within the next 5 minutes
  const now = new Date()
  const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000)
  
  return followUps.filter((fu: FollowUp) => {
    const dueDate = new Date(fu.dueDate)
    return dueDate >= now && dueDate <= fiveMinutesFromNow
  })
}

export default function NotificationChecker() {
  const { data: dueFollowUps } = useQuery({
    queryKey: ["due-follow-ups"],
    queryFn: getDueFollowUps,
    refetchInterval: 60000, // Check every minute
  })

  useEffect(() => {
    // Request notification permission
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission()
    }
  }, [])

  useEffect(() => {
    if (dueFollowUps && dueFollowUps.length > 0 && "Notification" in window && Notification.permission === "granted") {
      dueFollowUps.forEach((followUp) => {
        const dueDate = new Date(followUp.dueDate)
        const now = new Date()
        const timeDiff = dueDate.getTime() - now.getTime()
        
        // Notify if due within 2 minutes
        if (timeDiff <= 2 * 60 * 1000 && timeDiff > 0) {
          new Notification("Follow-up Reminder", {
            body: `${followUp.title} - ${followUp.contact.name}\nDue: ${dueDate.toLocaleTimeString()}`,
            icon: "/favicon.ico",
            tag: followUp.id, // Prevent duplicate notifications
          })
        }
      })
    }
  }, [dueFollowUps])

  return null // This component doesn't render anything
}