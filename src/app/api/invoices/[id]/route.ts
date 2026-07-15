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

    const invoice = await (prisma.invoice as any).findFirst({
      where: {
        id,
        contact: { userId: session.user.id },
      },
      include: {
        contact: {
          select: { id: true, name: true },
        },
      },
    })

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 })
    }

    return NextResponse.json(invoice)
  } catch (error) {
    console.error("Failed to fetch invoice:", error)
    return NextResponse.json(
      { error: "Failed to fetch invoice" },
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

    const existingInvoice = await (prisma.invoice as any).findFirst({
      where: {
        id,
        contact: { userId: session.user.id },
      },
    })

    if (!existingInvoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 })
    }

    const invoice = await (prisma.invoice as any).update({
      where: { id },
      data: {
        title: body.title,
        description: body.description || null,
        amount: body.amount ? parseFloat(body.amount) : null,
        invoiceDate: body.invoiceDate ? new Date(body.invoiceDate) : undefined,
        fileUrl: body.fileUrl || null,
        fileType: body.fileType || null,
        notes: body.notes || null,
        status: body.status || existingInvoice.status,
      },
    })

    return NextResponse.json(invoice)
  } catch (error) {
    console.error("Failed to update invoice:", error)
    return NextResponse.json(
      { error: "Failed to update invoice" },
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

    const existingInvoice = await (prisma.invoice as any).findFirst({
      where: {
        id,
        contact: { userId: session.user.id },
      },
    })

    if (!existingInvoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 })
    }

    await (prisma.invoice as any).delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to delete invoice:", error)
    return NextResponse.json(
      { error: "Failed to delete invoice" },
      { status: 500 }
    )
  }
}