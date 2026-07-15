import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"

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
    
    // Knowledge items don't have direct user ownership in this design,
    // but we should verify the item exists
    const existingItem = await prisma.knowledgeItem.findUnique({
      where: { id },
    })

    if (!existingItem) {
      return NextResponse.json(
        { error: "Knowledge item not found" },
        { status: 404 }
      )
    }

    await prisma.knowledgeItem.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to delete knowledge item:", error)
    return NextResponse.json(
      { error: "Failed to delete knowledge item" },
      { status: 500 }
    )
  }
}