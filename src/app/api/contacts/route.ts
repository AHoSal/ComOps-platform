import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"
import { sanitizeInput, checkRateLimit, isValidEmail, isValidPhone } from "@/lib/security"
import { logAudit } from "@/lib/audit-log"


export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const search = searchParams.get("search")

    const where: any = {
      userId: session.user.id,
    }
    
    if (search) {
      const sanitizedSearch = sanitizeInput(search)
      where.OR = [
        { name: { contains: sanitizedSearch } },
        { email: { contains: sanitizedSearch } },
        { company: { contains: sanitizedSearch } },
        { phoneNumber: { contains: sanitizedSearch } },
        { position: { contains: sanitizedSearch } },
        { tags: { contains: sanitizedSearch } },
        { notes: { contains: sanitizedSearch } },
      ]
    }

    const contacts = await (prisma.contact as any).findMany({
      where,
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json(contacts)
  } catch (error) {
    console.error("Failed to fetch contacts:", error)
    return NextResponse.json(
      { error: "Failed to fetch contacts" },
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

    // Rate limiting
    const rateLimit = checkRateLimit(`create_contact_${session.user.id}`, 5, 60000)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      )
    }

    const body = await request.json()
    
    if (!body.name || !body.name.trim()) {
      return NextResponse.json(
        { error: "Name is required" },
        { status: 400 }
      )
    }

    // Validate email if provided
    if (body.email && !isValidEmail(body.email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      )
    }

    // Validate phone if provided
    if (body.phoneNumber && !isValidPhone(body.phoneNumber)) {
      return NextResponse.json(
        { error: "Invalid phone number format" },
        { status: 400 }
      )
    }

    // Sanitize inputs
    const sanitizedData = {
      name: sanitizeInput(body.name.trim()),
      phoneNumber: body.phoneNumber ? sanitizeInput(body.phoneNumber) : null,
      email: body.email ? sanitizeInput(body.email.toLowerCase()) : null,
      company: body.company ? sanitizeInput(body.company) : null,
      position: body.position ? sanitizeInput(body.position) : null,
      notes: body.notes ? sanitizeInput(body.notes) : null,
      tags: Array.isArray(body.tags) 
        ? body.tags.map((tag: string) => sanitizeInput(tag)) 
        : [],
    }

    const contact = await (prisma.contact as any).create({
      data: {
        userId: session.user.id,
        name: sanitizedData.name,
        phoneNumber: sanitizedData.phoneNumber,
        email: sanitizedData.email,
        company: sanitizedData.company,
        position: sanitizedData.position,
        tags: JSON.stringify(sanitizedData.tags),
        notes: sanitizedData.notes,
      },
    })

    logAudit({
  userId: session.user.id,
  action: "CREATE",
  resource: "CONTACT",
  resourceId: contact.id,
  details: `Created contact: ${sanitizedData.name}`,
})
    return NextResponse.json(contact, { status: 201 })
  } catch (error) {
    console.error("Failed to create contact:", error)
    return NextResponse.json(
      { error: "Failed to create contact" },
      { status: 500 }
    )
  }
}