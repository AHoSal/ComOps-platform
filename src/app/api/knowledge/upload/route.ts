import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import { isAllowedFileType, isAllowedFileSize, sanitizeInput, checkRateLimit } from "@/lib/security"

// Simple OCR simulation - in production, use Tesseract.js or a cloud OCR service
async function simulateOCR(filename: string): Promise<string> {
  // In a real implementation, you would:
  // 1. Use Tesseract.js for client-side OCR
  // 2. Or use a service like Google Cloud Vision API
  // For now, we'll return a placeholder
  return `[OCR text would be extracted from ${filename}]`
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const rateLimit = checkRateLimit(`upload_${session.user.id}`, 10, 60000)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many uploads. Please try again later." },
        { status: 429 }
      )
    }

    const formData = await request.formData()
    const files = formData.getAll("files") as File[]
    const collectionId = formData.get("collectionId") as string | null

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 })
    }

    if (files.length > 5) {
      return NextResponse.json({ error: "Maximum 5 files per upload" }, { status: 400 })
    }

    // Store files outside public folder for security
    const uploadsDir = path.join(process.cwd(), "storage", "uploads", session.user.id)
    await mkdir(uploadsDir, { recursive: true })

    const uploadedItems = []

    for (const file of files) {
      if (!isAllowedFileType(file.type)) {
        return NextResponse.json({ error: `File type not allowed: ${file.type}` }, { status: 400 })
      }

      if (!isAllowedFileSize(file.size)) {
        return NextResponse.json({ error: `File too large: ${file.name}` }, { status: 400 })
      }

      const buffer = Buffer.from(await file.arrayBuffer())
      const sanitizedName = sanitizeInput(file.name).replace(/[^a-zA-Z0-9._-]/g, '_')
      const filename = `${Date.now()}-${sanitizedName}`
      const filepath = path.join(uploadsDir, filename)
      
      await writeFile(filepath, buffer)

      let type = "OTHER"
      if (file.type.startsWith("image/")) {
        type = "IMAGE"
      } else if (file.type.includes("pdf")) {
        type = "DOCUMENT"
      } else if (file.type.includes("document") || file.type.includes("word")) {
        type = "DOCUMENT"
      }

      const item = await prisma.knowledgeItem.create({
        data: {
          userId: session.user.id,
          title: sanitizedName,
          type,
          url: `/api/files/${session.user.id}/${filename}`, // Serve through API
          ocrText: type === "IMAGE" ? `[OCR text would be extracted from ${sanitizedName}]` : null,
          metadata: JSON.stringify({
            originalName: file.name,
            size: file.size,
            mimeType: file.type,
          }),
          collectionId: collectionId || null,
        },
      })

      uploadedItems.push(item)
    }

    return NextResponse.json(uploadedItems, { status: 201 })
  } catch (error) {
    console.error("Upload failed:", error)
    return NextResponse.json({ error: "Failed to upload files" }, { status: 500 })
  }
}