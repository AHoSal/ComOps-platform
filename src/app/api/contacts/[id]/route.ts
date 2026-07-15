import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"
import { sanitizeInput, isValidEmail, isValidPhone } from "@/lib/security"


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
    
    const contact = await (prisma.contact as any).findFirst({
  where: { id, userId: session.user.id },
  include: {
    communications: { orderBy: { createdAt: "desc" } },
    followUps: { orderBy: { dueDate: "desc" } },
    invoices: { orderBy: { invoiceDate: "desc" } },
  },
})

    if (!contact) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 })
    }

    return NextResponse.json(contact)
  } catch (error) {
    console.error("Failed to fetch contact:", error)
    return NextResponse.json(
      { error: "Failed to fetch contact" },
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

    if (!body.name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const existingContact = await (prisma.contact as any).findFirst({
      where: { id, userId: session.user.id },
    })

    if (!existingContact) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 })
    }

    if (body.email && !isValidEmail(body.email)) {
  return NextResponse.json({ error: "Invalid email format" }, { status: 400 })
}

if (body.phoneNumber && !isValidPhone(body.phoneNumber)) {
  return NextResponse.json({ error: "Invalid phone number format" }, { status: 400 })
}

// Sanitize inputs
const updateData = {
  name: sanitizeInput(body.name.trim()),
  phoneNumber: body.phoneNumber ? sanitizeInput(body.phoneNumber) : null,
  email: body.email ? sanitizeInput(body.email.toLowerCase()) : null,
  company: body.company ? sanitizeInput(body.company) : null,
  position: body.position ? sanitizeInput(body.position) : null,
  tags: JSON.stringify(body.tags || []),
  notes: body.notes ? sanitizeInput(body.notes) : null,
}

    const updatedContact = await prisma.contact.update({
      where: { id },
      data: {
        name: body.name,
        phoneNumber: body.phoneNumber || null,
        email: body.email || null,
        company: body.company || null,
        position: body.position || null,
        tags: JSON.stringify(body.tags || []),
        notes: body.notes || null,
      },
    })

    return NextResponse.json(updatedContact)
  } catch (error) {
    console.error("Failed to update contact:", error)
    return NextResponse.json(
      { error: "Failed to update contact" },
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
    
    const existingContact = await (prisma.contact as any).findFirst({
      where: { id, userId: session.user.id },
    })

    if (!existingContact) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 })
    }

    await prisma.contact.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to delete contact:", error)
    return NextResponse.json(
      { error: "Failed to delete contact" },
      { status: 500 }
    )
  }
}