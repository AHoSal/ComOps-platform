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

    const [recentComms, recentFollowUps, recentContacts] = await Promise.all([
      (prisma.communication as any).findMany({
        take: 3,
        orderBy: { createdAt: 'desc' },
        where: { contact: { userId } },
        include: { contact: true },
      }),
      (prisma.followUp as any).findMany({
        take: 3,
        orderBy: { createdAt: 'desc' },
        where: { contact: { userId } },
        include: { contact: true },
      }),
      (prisma.contact as any).findMany({
        take: 3,
        orderBy: { createdAt: 'desc' },
        where: { userId },
      }),
    ])

    const activities = [
      ...recentComms.map((comm: any) => ({
        id: comm.id,
        type: 'COMMUNICATION' as const,
        description: `${comm.type} with ${comm.contact.name}`,
        contactName: comm.contact.name,
        date: comm.createdAt.toISOString(),
      })),
      ...recentFollowUps.map((fu: any) => ({
        id: fu.id,
        type: 'FOLLOW_UP' as const,
        description: `Follow-up: ${fu.title}`,
        contactName: fu.contact.name,
        date: fu.createdAt.toISOString(),
      })),
      ...recentContacts.map((contact: any) => ({
        id: contact.id,
        type: 'CONTACT' as const,
        description: `New contact added`,
        contactName: contact.name,
        date: contact.createdAt.toISOString(),
      })),
    ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5)

    return NextResponse.json(activities)
  } catch (error) {
    console.error("Recent activity error:", error)
    return NextResponse.json(
      { error: "Failed to fetch recent activity" },
      { status: 500 }
    )
  }
}