import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security"


export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const communications = await (prisma.communication as any).findMany({
      orderBy: { createdAt: "desc" },
      where: {
        contact: { userId: session.user.id },
      },
      include: {
        contact: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    return NextResponse.json(communications)
  } catch (error) {
    console.error("Failed to fetch communications:", error)
    return NextResponse.json(
      { error: "Failed to fetch communications" },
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

    const rateLimit = checkRateLimit(`create_comm_${session.user.id}`, 10, 60000)
      if (!rateLimit.allowed) {
        return NextResponse.json(
          { error: "Too many requests. Please try again later." },
          { status: 429 }
        )
      }

    if (!body.contactId || !body.summary || !body.type) {
      return NextResponse.json(
        { error: "Contact, summary, and type are required" },
        { status: 400 }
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

    // Build communication data
    const commData: any = {
      contactId: body.contactId,
      type: body.type,
      summary: body.summary,
      importantInfo: body.importantInfo || null,
      agreements: body.agreements || null,
      outcomes: body.outcomes || null,
      nextSteps: body.nextSteps || null,
    }

    // Use custom date if provided
    if (body.customDate) {
      commData.createdAt = new Date(body.customDate)
    }

    const communication = await prisma.communication.create({
      data: commData,
    })

    if (body.createFollowUp && body.followUpTitle && body.followUpDueDate) {
      await prisma.followUp.create({
        data: {
          contactId: body.contactId,
          communicationId: communication.id,
          title: body.followUpTitle,
          dueDate: new Date(body.followUpDueDate),
          status: "PENDING",
        },
      })
    }

    return NextResponse.json(communication, { status: 201 })
  } catch (error) {
    console.error("Failed to create communication:", error)
    return NextResponse.json(
      { error: "Failed to create communication" },
      { status: 500 }
    )
  }
}