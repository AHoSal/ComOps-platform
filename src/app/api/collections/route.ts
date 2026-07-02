import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const include = searchParams.get("include")

    const collections = await prisma.knowledgeCollection.findMany({
      orderBy: { createdAt: "desc" },
      include: include === "items" ? {
        items: {
          take: 4,
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: { items: true },
        },
      } : {
        _count: {
          select: { items: true },
        },
      },
    })

    return NextResponse.json(collections)
  } catch (error) {
    console.error("Failed to fetch collections:", error)
    return NextResponse.json(
      { error: "Failed to fetch collections" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (!body.name) {
      return NextResponse.json(
        { error: "Name is required" },
        { status: 400 }
      )
    }

    const collection = await prisma.knowledgeCollection.create({
      data: {
        name: body.name,
        description: body.description || null,
        tags: JSON.stringify(body.tags || []),
        category: body.category || null,
      },
    })

    return NextResponse.json(collection, { status: 201 })
  } catch (error) {
    console.error("Failed to create collection:", error)
    return NextResponse.json(
      { error: "Failed to create collection" },
      { status: 500 }
    )
  }
}