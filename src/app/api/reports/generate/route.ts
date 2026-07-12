import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const userId = session.user.id
  const searchParams = request.nextUrl.searchParams
  const type = searchParams.get("type") || "DAILY"

  try {
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfWeek = new Date(now)
    startOfWeek.setDate(now.getDate() - now.getDay())
    startOfWeek.setHours(0, 0, 0, 0)
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    let content: any = {}

    if (type === "DAILY") {
      const [
        callsCompleted,
        followUpsCompleted,
        newContacts,
        tasksCompleted,
        totalCommunications,
      ] = await Promise.all([
        (prisma.communication as any).count({
          where: {
            contact: { userId },
            type: "CALL",
            createdAt: { gte: startOfDay },
          },
        }),
        (prisma.followUp as any).count({
          where: {
            contact: { userId },
            status: "COMPLETED",
            completedAt: { gte: startOfDay },
          },
        }),
        (prisma.contact as any).count({
          where: {
            userId,
            createdAt: { gte: startOfDay },
          },
        }),
        prisma.task.count({
          where: {
            status: "COMPLETED",
            updatedAt: { gte: startOfDay },
          },
        }),
        (prisma.communication as any).count({
          where: {
            contact: { userId },
            createdAt: { gte: startOfDay },
          },
        }),
      ])

      content = {
        dailyStats: {
          callsCompleted,
          followUpsCompleted,
          newContacts,
          tasksCompleted,
          totalCommunications,
        },
      }
    } else if (type === "WEEKLY") {
      const [
        totalCommunications,
        pendingFollowUps,
        pendingTasks,
        newRelationships,
        completedFollowUps,
        totalFollowUps,
        topContacts,
      ] = await Promise.all([
        (prisma.communication as any).count({
          where: {
            contact: { userId },
            createdAt: { gte: startOfWeek },
          },
        }),
        (prisma.followUp as any).count({
          where: {
            contact: { userId },
            status: "PENDING",
          },
        }),
        prisma.task.count({
          where: { status: { in: ["PENDING", "IN_PROGRESS"] } },
        }),
        (prisma.contact as any).count({
          where: {
            userId,
            createdAt: { gte: startOfWeek },
          },
        }),
        (prisma.followUp as any).count({
          where: {
            contact: { userId },
            status: "COMPLETED",
            completedAt: { gte: startOfWeek },
          },
        }),
        (prisma.followUp as any).count({
          where: {
            contact: { userId },
            createdAt: { gte: startOfWeek },
          },
        }),
        (prisma.communication as any).groupBy({
          by: ["contactId"],
          where: {
            contact: { userId },
            createdAt: { gte: startOfWeek },
          },
          _count: { contactId: true },
          orderBy: { _count: { contactId: "desc" } },
          take: 5,
        }),
      ])

      const followUpCompletionRate = totalFollowUps > 0 
        ? Math.round((completedFollowUps / totalFollowUps) * 100) 
        : 0

      const contactIds = topContacts.map((tc: any) => tc.contactId)
      const contacts = await prisma.contact.findMany({
        where: { id: { in: contactIds } },
        select: { id: true, name: true },
      })

      const topContactsData = topContacts.map((tc: any) => {
        const contact = contacts.find(c => c.id === tc.contactId)
        return {
          name: contact?.name || "Unknown",
          communications: tc._count.contactId,
          lastContact: new Date().toISOString(),
        }
      })

      content = {
        weeklyStats: {
          totalCommunications,
          pendingActions: pendingFollowUps + pendingTasks,
          newRelationships,
          followUpCompletionRate,
        },
        topContacts: topContactsData,
      }
    } else if (type === "MONTHLY") {
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
      const currentDay = Math.min(now.getDate(), daysInMonth)

      const [
        totalCommunications,
        completedFollowUps,
        newContacts,
        totalFollowUps,
        commTypeGroups,
        topContacts,
      ] = await Promise.all([
        (prisma.communication as any).count({
          where: {
            contact: { userId },
            createdAt: { gte: startOfMonth },
          },
        }),
        (prisma.followUp as any).count({
          where: {
            contact: { userId },
            status: "COMPLETED",
            completedAt: { gte: startOfMonth },
          },
        }),
        (prisma.contact as any).count({
          where: {
            userId,
            createdAt: { gte: startOfMonth },
          },
        }),
        (prisma.followUp as any).count({
          where: {
            contact: { userId },
            createdAt: { gte: startOfMonth },
          },
        }),
        (prisma.communication as any).groupBy({
          by: ["type"],
          where: {
            contact: { userId },
            createdAt: { gte: startOfMonth },
          },
          _count: { type: true },
          orderBy: { _count: { type: "desc" } },
          take: 1,
        }),
        (prisma.communication as any).groupBy({
          by: ["contactId"],
          where: {
            contact: { userId },
            createdAt: { gte: startOfMonth },
          },
          _count: { contactId: true },
          orderBy: { _count: { contactId: "desc" } },
          take: 5,
        }),
      ])

      const followUpCompletionRate = totalFollowUps > 0 
        ? Math.round((completedFollowUps / totalFollowUps) * 100) 
        : 0

      const topCommunicationType = commTypeGroups.length > 0 
        ? commTypeGroups[0].type 
        : "N/A"

      const averageCommunicationsPerDay = currentDay > 0 
        ? Math.round(totalCommunications / currentDay) 
        : 0

      const contactIds = topContacts.map((tc: any) => tc.contactId)
      const contacts = await prisma.contact.findMany({
        where: { id: { in: contactIds } },
        select: { id: true, name: true },
      })

      const topContactsData = topContacts.map((tc: any) => {
        const contact = contacts.find(c => c.id === tc.contactId)
        return {
          name: contact?.name || "Unknown",
          communications: tc._count.contactId,
          lastContact: new Date().toISOString(),
        }
      })

      content = {
        monthlyStats: {
          totalCommunications,
          completedFollowUps,
          newContacts,
          topCommunicationType,
          averageCommunicationsPerDay,
          followUpCompletionRate,
        },
        topContacts: topContactsData,
      }
    }

    const period = type === "DAILY"
      ? startOfDay.toISOString().split("T")[0]
      : type === "WEEKLY"
      ? `Week ${Math.ceil(startOfWeek.getDate() / 7)}, ${startOfWeek.toLocaleString('default', { month: 'long' })} ${startOfWeek.getFullYear()}`
      : `${startOfMonth.toLocaleString('default', { month: 'long' })} ${startOfMonth.getFullYear()}`

    const report = await prisma.report.create({
      data: {
        type,
        content: JSON.stringify(content),
        period,
      },
    })

    return NextResponse.json(report)
  } catch (error) {
    console.error("Failed to generate report:", error)
    return NextResponse.json(
      { error: "Failed to generate report" },
      { status: 500 }
    )
  }
}