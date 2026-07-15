import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security"


export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get("status")

    const where: any = {
      contact: { userId: session.user.id },
    }
    if (status && status !== "ALL") {
      where.status = status
    }

    const followUps = await (prisma.followUp as any).findMany({
      where,
      orderBy: { dueDate: "asc" },
      include: {
        contact: {
          select: {
            id: true,
            name: true,
          },
        },
        communication: {
          select: {
            id: true,
            summary: true,
          },
        },
      },
    })

    return NextResponse.json(followUps)
  } catch (error) {
    console.error("Failed to fetch follow-ups:", error)
    return NextResponse.json(
      { error: "Failed to fetch follow-ups" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()

    if (!body.contactId || !body.title || !body.dueDate) {
      return NextResponse.json(
        { error: "Contact, title, and due date are required" },
        { status: 400 }
      )
    }

    const rateLimit = checkRateLimit(`create_followup_${session.user.id}`, 10, 60000)
      if (!rateLimit.allowed) {
        return NextResponse.json(
          { error: "Too many requests. Please try again later." },
          { status: 429 }
        )
      }

    const contact = await (prisma.contact as any).findFirst({
      where: {
        id: body.contactId,
        userId: session.user.id,
      },
    })

    if (!contact) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 })
    }

    const followUp = await prisma.followUp.create({
      data: {
        contactId: body.contactId,
        title: body.title,
        description: body.description || null,
        dueDate: new Date(body.dueDate),
        status: "PENDING",
      },
    })

    return NextResponse.json(followUp, { status: 201 })
  } catch (error) {
    console.error("Failed to create follow-up:", error)
    return NextResponse.json(
      { error: "Failed to create follow-up" },
      { status: 500 }
    )
  }
}