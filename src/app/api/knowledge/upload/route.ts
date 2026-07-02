import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { writeFile, mkdir } from "fs/promises"
import path from "path"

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
    const formData = await request.formData()
    const files = formData.getAll("files") as File[]
    const collectionId = formData.get("collectionId") as string | null

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: "No files provided" },
        { status: 400 }
      )
    }

    // Ensure uploads directory exists
    const uploadsDir = path.join(process.cwd(), "public", "uploads")
    await mkdir(uploadsDir, { recursive: true })

    const uploadedItems = []

    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer())
      const filename = `${Date.now()}-${file.name}`
      const filepath = path.join(uploadsDir, filename)
      
      await writeFile(filepath, buffer)

      // Determine file type
      let type = "OTHER"
      if (file.type.startsWith("image/")) {
        type = file.type.includes("screenshot") ? "SCREENSHOT" : "IMAGE"
      } else if (file.type.includes("pdf")) {
        type = "DOCUMENT"
      } else if (file.type.includes("document") || file.type.includes("word")) {
        type = "DOCUMENT"
      }

      // Perform OCR for images
      let ocrText = null
      if (type === "IMAGE" || type === "SCREENSHOT") {
        ocrText = await simulateOCR(filename)
      }

      const item = await prisma.knowledgeItem.create({
        data: {
          title: file.name,
          type,
          url: `/uploads/${filename}`,
          ocrText,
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
    return NextResponse.json(
      { error: "Failed to upload files" },
      { status: 500 }
    )
  }
}