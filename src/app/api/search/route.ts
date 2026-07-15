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

    // Search contacts - increased to 20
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
      take: 20,
      orderBy: { updatedAt: "desc" },
    })

    contacts.forEach((contact: any) => {
      results.push({
        type: "contact",
        id: contact.id,
        title: contact.name,
        description: `${contact.company || ""} ${contact.position || ""} ${contact.email || ""}`.trim(),
        url: `/dashboard/contacts/${contact.id}`,
        date: contact.updatedAt.toISOString(),
        relevance: "Contact match",
      })
    })

    // Search communications - increased to 20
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
      take: 20,
      orderBy: { createdAt: "desc" },
    })

    communications.forEach((comm: any) => {
      results.push({
        type: "communication",
        id: comm.id,
        title: `${comm.type}: ${comm.summary.substring(0, 100)}`,
        description: `With ${comm.contact.name}${comm.outcomes ? ` - ${comm.outcomes.substring(0, 100)}` : ""}`,
        url: `/dashboard/contacts/${comm.contact.id}`,
        date: comm.createdAt.toISOString(),
        relevance: "Communication match",
      })
    })

    // Search follow-ups - increased to 20
    const followUps = await (prisma.followUp as any).findMany({
      where: {
        contact: { userId },
        OR: [
          { title: { contains: searchTerm } },
          { description: { contains: searchTerm } },
          { outcomeNotes: { contains: searchTerm } },
          { outcome: { contains: searchTerm } },
        ],
      },
      include: {
        contact: { select: { id: true, name: true } },
      },
      take: 20,
      orderBy: { dueDate: "desc" },
    })

    followUps.forEach((fu: any) => {
      results.push({
        type: "followup",
        id: fu.id,
        title: fu.title,
        description: `Follow-up for ${fu.contact.name} - Status: ${fu.status}${fu.outcome ? ` - ${fu.outcome}` : ""}`,
        url: `/dashboard/follow-ups`,
        date: fu.dueDate.toISOString(),
        relevance: "Follow-up match",
      })
    })

    // Search tasks - increased to 20
    const tasks = await prisma.task.findMany({
      where: {
        OR: [
          { title: { contains: searchTerm } },
          { description: { contains: searchTerm } },
        ],
      },
      take: 20,
      orderBy: { createdAt: "desc" },
    })

    tasks.forEach((task: any) => {
      results.push({
        type: "task",
        id: task.id,
        title: task.title,
        description: task.description || `Status: ${task.status}`,
        url: `/dashboard/tasks`,
        date: task.createdAt.toISOString(),
        relevance: "Task match",
      })
    })

    // Search saved messages - increased to 20
    const messages = await (prisma.savedMessage as any).findMany({
      where: {
        OR: [
          { title: { contains: searchTerm } },
          { content: { contains: searchTerm } },
          { tags: { contains: searchTerm } },
          { category: { contains: searchTerm } },
        ],
      },
      take: 20,
      orderBy: { createdAt: "desc" },
    })

    messages.forEach((msg: any) => {
      results.push({
        type: "message",
        id: msg.id,
        title: msg.title,
        description: msg.content.substring(0, 150),
        url: `/dashboard/messages`,
        date: msg.createdAt.toISOString(),
        relevance: "Message match",
      })
    })

    // Search knowledge items (including OCR text) - increased to 20
    const knowledgeItems = await (prisma.knowledgeItem as any).findMany({
      where: {
        OR: [
          { title: { contains: searchTerm } },
          { ocrText: { contains: searchTerm } },
          { notes: { contains: searchTerm } },
          { metadata: { contains: searchTerm } },
        ],
      },
      take: 20,
      orderBy: { createdAt: "desc" },
    })

    knowledgeItems.forEach((item: any) => {
      results.push({
        type: "knowledge",
        id: item.id,
        title: item.title,
        description: item.ocrText 
          ? `OCR: ${item.ocrText.substring(0, 150)}` 
          : item.notes?.substring(0, 150) || "Knowledge item",
        url: `/dashboard/knowledge`,
        date: item.createdAt.toISOString(),
        relevance: item.ocrText?.includes(searchTerm) ? "OCR text match" : "Knowledge match",
      })
    })

    // Search invoices - NEW
    const invoices = await (prisma.invoice as any).findMany({
      where: {
        contact: { userId },
        OR: [
          { title: { contains: searchTerm } },
          { description: { contains: searchTerm } },
          { notes: { contains: searchTerm } },
        ],
      },
      include: {
        contact: { select: { id: true, name: true } },
      },
      take: 20,
      orderBy: { invoiceDate: "desc" },
    })

    invoices.forEach((invoice: any) => {
      results.push({
        type: "invoice",
        id: invoice.id,
        title: invoice.title,
        description: `Invoice for ${invoice.contact.name} - ${invoice.status}${invoice.amount ? ` - $${invoice.amount}` : ""}`,
        url: `/dashboard/invoices`,
        date: invoice.invoiceDate.toISOString(),
        relevance: "Invoice match",
      })
    })

    // Sort by date (newest first)
    results.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    return NextResponse.json(results.slice(0, 50))
  } catch (error) {
    console.error("Search error:", error)
    return NextResponse.json({ error: "Search failed" }, { status: 500 })
  }
}