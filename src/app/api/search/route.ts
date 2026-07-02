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
  const query = searchParams.get("q")

  if (!query || query.trim().length === 0) {
    return NextResponse.json([])
  }

  try {
    const searchTerm = query.trim()
    const results: any[] = []

    const contacts = await (prisma.contact as any).findMany({
      where: {
        userId,
        OR: [
          { name: { contains: searchTerm } },
          { email: { contains: searchTerm } },
          { company: { contains: searchTerm } },
          { position: { contains: searchTerm } },
          { phoneNumber: { contains: searchTerm } },
          { notes: { contains: searchTerm } },
          { tags: { contains: searchTerm } },
        ],
      },
      take: 5,
    })

    contacts.forEach((contact: any) => {
      results.push({
        type: "contact",
        id: contact.id,
        title: contact.name,
        description: `${contact.company || ""} ${contact.position || ""}`.trim(),
        url: `/dashboard/contacts/${contact.id}`,
        date: contact.updatedAt.toISOString(),
        relevance: "Contact match",
      })
    })

    const communications = await (prisma.communication as any).findMany({
      where: {
        contact: { userId },
        OR: [
          { summary: { contains: searchTerm } },
          { importantInfo: { contains: searchTerm } },
          { agreements: { contains: searchTerm } },
          { outcomes: { contains: searchTerm } },
          { nextSteps: { contains: searchTerm } },
        ],
      },
      include: {
        contact: { select: { id: true, name: true } },
      },
      take: 5,
    })

    communications.forEach((comm: any) => {
      results.push({
        type: "communication",
        id: comm.id,
        title: `${comm.type}: ${comm.summary.substring(0, 100)}`,
        description: `With ${comm.contact.name}`,
        url: `/dashboard/contacts/${comm.contact.id}`,
        date: comm.createdAt.toISOString(),
        relevance: "Communication match",
      })
    })

    const followUps = await (prisma.followUp as any).findMany({
      where: {
        contact: { userId },
        OR: [
          { title: { contains: searchTerm } },
          { description: { contains: searchTerm } },
          { outcomeNotes: { contains: searchTerm } },
        ],
      },
      include: {
        contact: { select: { id: true, name: true } },
      },
      take: 5,
    })

    followUps.forEach((fu: any) => {
      results.push({
        type: "followup",
        id: fu.id,
        title: fu.title,
        description: `Follow-up for ${fu.contact.name} - Status: ${fu.status}`,
        url: `/dashboard/follow-ups`,
        date: fu.dueDate.toISOString(),
        relevance: "Follow-up match",
      })
    })

    return NextResponse.json(results.slice(0, 20))
  } catch (error) {
    console.error("Search error:", error)
    return NextResponse.json({ error: "Search failed" }, { status: 500 })
  }
}