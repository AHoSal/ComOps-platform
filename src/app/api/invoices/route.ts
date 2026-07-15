import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security"

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const contactId = searchParams.get("contactId")
    const status = searchParams.get("status")
    const search = searchParams.get("search")

    const where: any = {
      contact: { userId: session.user.id },
    }

    if (contactId) {
      where.contactId = contactId
    }

    if (status && status !== "ALL") {
      where.status = status
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { notes: { contains: search } },
      ]
    }

    const invoices = await (prisma.invoice as any).findMany({
      where,
      orderBy: { invoiceDate: "desc" },
      include: {
        contact: {
          select: {
            id: true,
            name: true,
            company: true,
          },
        },
      },
    })

    return NextResponse.json(invoices)
  } catch (error) {
    console.error("Failed to fetch invoices:", error)
    return NextResponse.json(
      { error: "Failed to fetch invoices" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const rateLimit = checkRateLimit(`create_invoice_${session.user.id}`, 5, 60000)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      )
    }

    const body = await request.json()

    if (!body.contactId || !body.title) {
      return NextResponse.json(
        { error: "Contact and title are required" },
        { status: 400 }
      )
    }

    // Verify the contact belongs to the user
    const contact = await (prisma.contact as any).findFirst({
      where: {
        id: body.contactId,
        userId: session.user.id,
      },
    })

    if (!contact) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 })
    }

    const invoice = await (prisma.invoice as any).create({
      data: {
        contactId: body.contactId,
        title: body.title,
        description: body.description || null,
        amount: body.amount ? parseFloat(body.amount) : null,
        invoiceDate: body.invoiceDate ? new Date(body.invoiceDate) : new Date(),
        fileUrl: body.fileUrl || null,
        fileType: body.fileType || null,
        notes: body.notes || null,
        status: body.status || "PENDING",
      },
    })

    return NextResponse.json(invoice, { status: 201 })
  } catch (error) {
    console.error("Failed to create invoice:", error)
    return NextResponse.json(
      { error: "Failed to create invoice" },
      { status: 500 }
    )
  }
}