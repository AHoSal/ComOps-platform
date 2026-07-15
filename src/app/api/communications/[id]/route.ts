import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    
    // Verify ownership through contact relation
    const communication = await prisma.communication.findFirst({
      where: {
        id,
        contact: {
          userId: session.user.id,
        },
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

    if (!communication) {
      return NextResponse.json(
        { error: "Communication not found" },
        { status: 404 }
      )
    }

    return NextResponse.json(communication)
  } catch (error) {
    console.error("Failed to fetch communication:", error)
    return NextResponse.json(
      { error: "Failed to fetch communication" },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    if (!body.summary || !body.type) {
      return NextResponse.json(
        { error: "Summary and type are required" },
        { status: 400 }
      )
    }

    // Verify ownership
    const existingComm = await prisma.communication.findFirst({
      where: {
        id,
        contact: {
          userId: session.user.id,
        },
      },
    })

    if (!existingComm) {
      return NextResponse.json(
        { error: "Communication not found" },
        { status: 404 }
      )
    }

    const updateData: any = {
      type: body.type,
      summary: body.summary,
      importantInfo: body.importantInfo || null,
      agreements: body.agreements || null,
      outcomes: body.outcomes || null,
      nextSteps: body.nextSteps || null,
    }

    if (body.customDate) {
      updateData.createdAt = new Date(body.customDate)
    }

    const communication = await prisma.communication.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json(communication)
  } catch (error) {
    console.error("Failed to update communication:", error)
    return NextResponse.json(
      { error: "Failed to update communication" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    
    // Verify ownership
    const existingComm = await prisma.communication.findFirst({
      where: {
        id,
        contact: {
          userId: session.user.id,
        },
      },
    })

    if (!existingComm) {
      return NextResponse.json(
        { error: "Communication not found" },
        { status: 404 }
      )
    }

    await prisma.communication.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to delete communication:", error)
    return NextResponse.json(
      { error: "Failed to delete communication" },
      { status: 500 }
    )
  }
}