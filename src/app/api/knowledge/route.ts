import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const collectionId = searchParams.get("collectionId")

    const where: any = {}
    if (collectionId) {
      where.collectionId = collectionId
    }

    const items = await prisma.knowledgeItem.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        collection: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    return NextResponse.json(items)
  } catch (error) {
    console.error("Failed to fetch knowledge items:", error)
    return NextResponse.json(
      { error: "Failed to fetch knowledge items" },
      { status: 500 }
    )
  }
}