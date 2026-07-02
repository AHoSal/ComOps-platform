import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id

    const [
      totalContacts,
      recentCommunications,
      pendingFollowUps,
      activeTasks,
      overdueItems,
    ] = await Promise.all([
      (prisma.contact as any).count({ where: { userId } }),
      (prisma.communication as any).count({
        where: {
          contact: { userId },
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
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
      (prisma.followUp as any).count({
        where: {
          contact: { userId },
          status: "PENDING",
          dueDate: { lt: new Date() },
        },
      }),
    ])

    return NextResponse.json({
      totalContacts,
      recentCommunications,
      pendingFollowUps,
      activeTasks,
      overdueItems,
    })
  } catch (error) {
    console.error("Dashboard stats error:", error)
    return NextResponse.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 }
    )
  }
}