import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { auth } from "@/lib/auth"
import moment from "moment-jalaali"

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const userId = session.user.id
  const searchParams = request.nextUrl.searchParams
  const monthParam = searchParams.get("month") // Format: YYYY-MM (Christian)
  const jalaaliMonthParam = searchParams.get("jalaaliMonth") // Format: YYYY-MM (Jalaali)

  try {
    const now = new Date()
    let startOfMonth: Date
    let endOfMonth: Date
    let monthName: string
    let year: number
    let isJalaali = false

    if (jalaaliMonthParam) {
      // Parse Jalaali month
      const [jYear, jMonth] = jalaaliMonthParam.split("-").map(Number)
      
      // Create moment with Jalaali date (first day of month)
      const startJalaali = moment(`${jYear}/${jMonth}/1`, 'jYYYY/jMM/jD')
      startOfMonth = startJalaali.toDate()
      
      // Get the last day of the Jalaali month
      const daysInJalaaliMonth = moment.jDaysInMonth(jYear, jMonth - 1)
      const endJalaali = moment(`${jYear}/${jMonth}/${daysInJalaaliMonth}`, 'jYYYY/jMM/jD')
      endOfMonth = endJalaali.endOf('day').toDate()
      
      const jalaaliMonthNames = [
        "Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar",
        "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand"
      ]
      monthName = jalaaliMonthNames[jMonth - 1]
      year = jYear
      isJalaali = true
    } else if (monthParam) {
      // Parse Christian month
      const [y, m] = monthParam.split("-").map(Number)
      startOfMonth = new Date(y, m - 1, 1)
      endOfMonth = new Date(y, m, 0, 23, 59, 59)
      monthName = startOfMonth.toLocaleString('default', { month: 'long' })
      year = y
    } else {
      // Default to current month
      startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
      monthName = now.toLocaleString('default', { month: 'long' })
      year = now.getFullYear()
    }

    console.log("Date range:", {
      jalaaliMonthParam,
      startOfMonth: startOfMonth.toISOString(),
      endOfMonth: endOfMonth.toISOString(),
      isJalaali
    })

    const communications = await (prisma.communication as any).findMany({
      where: {
        contact: { userId },
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      include: {
        contact: {
          select: {
            name: true,
            company: true,
            phoneNumber: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({
      communications,
      month: monthName,
      year,
      isJalaali,
    })
  } catch (error) {
    console.error("Failed to fetch monthly communications:", error)
    return NextResponse.json(
      { error: "Failed to fetch monthly communications" },
      { status: 500 }
    )
  }
}