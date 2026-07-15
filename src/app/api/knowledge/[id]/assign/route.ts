import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"

export async function PATCH(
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

    const existingItem = await prisma.knowledgeItem.findUnique({
      where: { id },
    })

    if (!existingItem) {
      return NextResponse.json(
        { error: "Knowledge item not found" },
        { status: 404 }
      )
    }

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