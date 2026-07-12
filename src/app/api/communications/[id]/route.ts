import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    const communication = await prisma.communication.findUnique({
      where: { id },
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
    const { id } = await params
    const body = await request.json()

    if (!body.summary || !body.type) {
      return NextResponse.json(
        { error: "Summary and type are required" },
        { status: 400 }
      )
    }

    // Build update data
    const updateData: any = {
      type: body.type,
      summary: body.summary,
      importantInfo: body.importantInfo || null,
      agreements: body.agreements || null,
      outcomes: body.outcomes || null,
      nextSteps: body.nextSteps || null,
    }

    // Use custom date if provided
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
    const { id } = await params
    
    await prisma.communication.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to delete communication:", error)
    return NextResponse.json(
      { error: "Failed to delete communication" },
      { status: 500 }
    )
  }
}