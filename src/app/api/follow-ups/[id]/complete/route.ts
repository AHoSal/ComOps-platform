import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    if (!body.outcome) {
      return NextResponse.json(
        { error: "Outcome is required" },
        { status: 400 }
      )
    }

    const followUp = await prisma.followUp.update({
      where: { id },
      data: {
        status: "COMPLETED",
        outcome: body.outcome,
        outcomeNotes: body.outcomeNotes || null,
        completedAt: new Date(),
      },
    })

    // Extract task from outcome if applicable
    if (body.outcomeNotes) {
      const taskKeywords = ["send", "call", "prepare", "schedule", "follow up", "review"]
      const notes = body.outcomeNotes.toLowerCase()
      
      if (taskKeywords.some(keyword => notes.includes(keyword))) {
        await prisma.task.create({
          data: {
            title: `Follow-up task: ${body.outcomeNotes.substring(0, 100)}`,
            description: body.outcomeNotes,
            source: followUp.id,
            sourceType: "FOLLOW_UP",
            status: "PENDING",
          },
        })
      }
    }

    return NextResponse.json(followUp)
  } catch (error) {
    console.error("Failed to complete follow-up:", error)
    return NextResponse.json(
      { error: "Failed to complete follow-up" },
      { status: 500 }
    )
  }
}