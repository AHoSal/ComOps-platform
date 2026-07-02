import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const type = searchParams.get("type") || "DAILY"

  try {
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()))
    const startOfLastWeek = new Date(startOfWeek.getTime() - 7 * 24 * 60 * 60 * 1000)

    let content: any = {}

    if (type === "DAILY") {
      const [
        callsCompleted,
        followUpsCompleted,
        newContacts,
        tasksCompleted,
        totalCommunications,
      ] = await Promise.all([
        prisma.communication.count({
          where: {
            type: "CALL",
            createdAt: { gte: startOfDay },
          },
        }),
        prisma.followUp.count({
          where: {
            status: "COMPLETED",
            completedAt: { gte: startOfDay },
          },
        }),
        prisma.contact.count({
          where: {
            createdAt: { gte: startOfDay },
          },
        }),
        prisma.task.count({
          where: {
            status: "COMPLETED",
            updatedAt: { gte: startOfDay },
          },
        }),
        prisma.communication.count({
          where: {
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
        pendingActions,
        newRelationships,
        completedFollowUps,
        totalFollowUps,
        topContacts,
      ] = await Promise.all([
        prisma.communication.count({
          where: { createdAt: { gte: startOfWeek } },
        }),
        Promise.all([
          prisma.followUp.count({
            where: { status: "PENDING" },
          }),
          prisma.task.count({
            where: { status: { in: ["PENDING", "IN_PROGRESS"] } },
          }),
        ]).then(([followUps, tasks]) => followUps + tasks),
        prisma.contact.count({
          where: { createdAt: { gte: startOfWeek } },
        }),
        prisma.followUp.count({
          where: {
            status: "COMPLETED",
            completedAt: { gte: startOfWeek },
          },
        }),
        prisma.followUp.count({
          where: { createdAt: { gte: startOfWeek } },
        }),
        prisma.communication.groupBy({
          by: ["contactId"],
          where: { createdAt: { gte: startOfWeek } },
          _count: { contactId: true },
          orderBy: { _count: { contactId: "desc" } },
          take: 5,
        }),
      ])

      const followUpCompletionRate = totalFollowUps > 0 
        ? Math.round((completedFollowUps / totalFollowUps) * 100) 
        : 0

      // Get contact names for top contacts
      const contactIds = topContacts.map(tc => tc.contactId)
      const contacts = await prisma.contact.findMany({
        where: { id: { in: contactIds } },
        select: { id: true, name: true },
      })

      const topContactsData = topContacts.map(tc => {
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
          pendingActions,
          newRelationships,
          followUpCompletionRate,
        },
        topContacts: topContactsData,
      }
    }

    const period = type === "DAILY"
      ? startOfDay.toISOString().split("T")[0]
      : `Week ${Math.ceil(startOfWeek.getDate() / 7)}`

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