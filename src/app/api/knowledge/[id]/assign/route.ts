import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const item = await prisma.knowledgeItem.update({
      where: { id },
      data: {
        collectionId: body.collectionId || null,
      },
    })

    return NextResponse.json(item)
  } catch (error) {
    console.error("Failed to assign collection:", error)
    return NextResponse.json(
      { error: "Failed to assign collection" },
      { status: 500 }
    )
  }
}