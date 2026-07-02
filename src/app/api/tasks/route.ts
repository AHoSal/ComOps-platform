import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get("status")

    const where: any = {}
    if (status && status !== "ALL") {
      where.status = status
    }

    const tasks = await prisma.task.findMany({
      where,
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
    })

    return NextResponse.json(tasks)
  } catch (error) {
    console.error("Failed to fetch tasks:", error)
    return NextResponse.json(
      { error: "Failed to fetch tasks" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (!body.title) {
      return NextResponse.json(
        { error: "Title is required" },
        { status: 400 }
      )
    }

    const taskData: any = {
      title: body.title,
      description: body.description || null,
      status: "PENDING",
      source: body.source || "MANUAL",
      sourceType: body.sourceType || "MANUAL",
    }

    // Only add dueDate if it's provided
    if (body.dueDate) {
      taskData.dueDate = new Date(body.dueDate)
    }

    // Only add reminder if it's provided
    if (body.reminder) {
      taskData.reminder = new Date(body.reminder)
    }

    const task = await prisma.task.create({
      data: taskData,
    })

    return NextResponse.json(task, { status: 201 })
  } catch (error) {
    console.error("Failed to create task:", error)
    return NextResponse.json(
      { error: "Failed to create task" },
      { status: 500 }
    )
  }
}