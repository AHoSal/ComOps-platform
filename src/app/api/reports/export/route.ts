import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"
import * as XLSX from 'xlsx'

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const userId = session.user.id
  const searchParams = request.nextUrl.searchParams
  const type = searchParams.get("type") || "MONTHLY"

  try {
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const currentDay = Math.min(now.getDate(), daysInMonth)

    let wb = XLSX.utils.book_new()
    let fileName = ""

    if (type === "MONTHLY") {
      const [
        totalCommunications,
        completedFollowUps,
        newContacts,
        commTypeGroups,
        topContacts,
      ] = await Promise.all([
        (prisma.communication as any).count({
          where: {
            contact: { userId },
            createdAt: { gte: startOfMonth },
          },
        }),
        (prisma.followUp as any).count({
          where: {
            contact: { userId },
            status: "COMPLETED",
            completedAt: { gte: startOfMonth },
          },
        }),
        (prisma.contact as any).count({
          where: {
            userId,
            createdAt: { gte: startOfMonth },
          },
        }),
        (prisma.communication as any).groupBy({
          by: ["type"],
          where: {
            contact: { userId },
            createdAt: { gte: startOfMonth },
          },
          _count: { type: true },
          orderBy: { _count: { type: "desc" } },
          take: 1,
        }),
        (prisma.communication as any).groupBy({
          by: ["contactId"],
          where: {
            contact: { userId },
            createdAt: { gte: startOfMonth },
          },
          _count: { contactId: true },
          orderBy: { _count: { contactId: "desc" } },
          take: 10,
        }),
      ])

      const topCommType = commTypeGroups.length > 0 ? commTypeGroups[0].type : "N/A"
      const avgPerDay = currentDay > 0 ? Math.round(totalCommunications / currentDay) : 0

      const monthlyData = [
        ["Monthly Report", `${startOfMonth.toLocaleString('default', { month: 'long' })} ${startOfMonth.getFullYear()}`],
        [""],
        ["Metric", "Value"],
        ["Total Communications", totalCommunications],
        ["Completed Follow-ups", completedFollowUps],
        ["New Contacts", newContacts],
        ["Top Communication Type", topCommType],
        ["Average Communications/Day", avgPerDay],
      ]

      const ws = XLSX.utils.aoa_to_sheet(monthlyData)
      ws['!cols'] = [{ wch: 30 }, { wch: 15 }]
      XLSX.utils.book_append_sheet(wb, ws, "Monthly Summary")

      if (topContacts.length > 0) {
        const contactIds = topContacts.map((tc: any) => tc.contactId)
        const contacts = await prisma.contact.findMany({
          where: { id: { in: contactIds } },
          select: { id: true, name: true },
        })

        const contactsData = [
          ["Contact Name", "Communications"],
          ...topContacts.map((tc: any) => {
            const contact = contacts.find(c => c.id === tc.contactId)
            return [contact?.name || "Unknown", tc._count.contactId]
          }),
        ]
        const ws2 = XLSX.utils.aoa_to_sheet(contactsData)
        ws2['!cols'] = [{ wch: 25 }, { wch: 18 }]
        XLSX.utils.book_append_sheet(wb, ws2, "Top Contacts")
      }

      fileName = `monthly_report_${startOfMonth.getFullYear()}_${startOfMonth.getMonth() + 1}.xlsx`
    }

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" })

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    })
  } catch (error) {
    console.error("Export failed:", error)
    return NextResponse.json(
      { error: "Failed to export report" },
      { status: 500 }
    )
  }
}