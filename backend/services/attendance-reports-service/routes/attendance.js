import express from "express";
import { authenticateToken, requireAdminOrWarden, prisma } from '@hostel/shared';

const router = express.Router();

// Utility to build date range
function buildDateRange(date, from, to) {
  if (date) {
    const d0 = new Date(date);
    d0.setHours(0, 0, 0, 0);
    const d1 = new Date(d0);
    d1.setDate(d1.getDate() + 1);
    return { gte: d0, lt: d1 };
  }
  if (from || to) {
    const gte = from ? new Date(from) : undefined;
    const lt = to ? new Date(to) : undefined;
    if (gte) gte.setHours(0, 0, 0, 0);
    if (lt) {
      lt.setHours(0, 0, 0, 0);
      lt.setDate(lt.getDate() + 1);
    }
    return { ...(gte ? { gte } : {}), ...(lt ? { lt } : {}) };
  }
  return undefined;
}

// Scope filter for Admin vs Warden vs Student
function buildRoleScope(user, hostelId) {
  // Student can only see own attendance
  if (user.role === "STUDENT") {
    if (!user.student) return { studentId: "NONE" };
    return { studentId: user.student.id };
  }

  // Admin can optionally filter by hostel, else all
  if (user.role === "ADMIN") {
    if (hostelId) return { student: { hostelId } };
    return {};
  }

  // Warden: only their assigned hostel
  if (user.role === "WARDEN") {
    // First check if warden has an assigned hostel
    if (!user.warden || !user.warden.hostelId) {
      return { studentId: "NONE" }; // No access if warden has no assigned hostel
    }
    
    // If hostelId parameter is provided, must match warden's assigned hostel
    if (hostelId && hostelId !== user.warden.hostelId) {
      return { studentId: "NONE" }; // No access to other hostels
    }
    
    // Return attendance for students from warden's assigned hostel
    return { student: { hostelId: user.warden.hostelId } };
  }

  return {};
}

// Get attendance records
router.get("/", authenticateToken, async (req, res) => {
  try {
    const { date, studentId, hostelId, from, to } = req.query;
    const user = req.user;

    const where = { ...buildRoleScope(user, hostelId) };

    // Optional explicit student filter (Admin/Warden)
    if (user.role === "ADMIN" || user.role === "WARDEN") {
      if (studentId) where.studentId = studentId;
    }

    const dateRange = buildDateRange(date, from, to);
    if (dateRange) where.date = dateRange;

    const attendance = await prisma.attendance.findMany({
      where,
      include: {
        student: {
          include: {
            hostel: true,
            room: true,
            user: { select: { email: true } },
          },
        },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });

    res.json(attendance);
  } catch (error) {
    console.error("Get attendance error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Mark attendance (Admin/Warden only)
router.post("/", authenticateToken, requireAdminOrWarden, async (req, res) => {
  try {
    const { studentId, date, status } = req.body;

    if (!studentId || !date || !status) {
      return res.status(400).json({ error: "Student ID, date, and status required" });
    }

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    const attendance = await prisma.attendance.upsert({
      where: { studentId_date: { studentId, date: targetDate } },
      update: { status },
      create: { studentId, date: targetDate, status },
      include: {
        student: {
          include: {
            hostel: true,
            room: true,
          },
        },
      },
    });

    res.json(attendance);
  } catch (error) {
    console.error("Mark attendance error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get attendance summary for last 7 days
router.get("/summary", authenticateToken, requireAdminOrWarden, async (req, res) => {
  try {
    const { hostelId } = req.query;
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const where = {
      date: { gte: sevenDaysAgo },
      ...(hostelId ? { student: { hostelId } } : {}),
    };

    const attendance = await prisma.attendance.findMany({
      where,
      include: { student: { include: { hostel: true } } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });

    const summary = attendance.reduce((acc, record) => {
      const dateKey = record.date.toISOString().split("T")[0];
      if (!acc[dateKey]) acc[dateKey] = { date: dateKey, present: 0, absent: 0, leave: 0 };
      acc[dateKey][record.status.toLowerCase()]++;
      return acc;
    }, {});

    res.json(Object.values(summary));
  } catch (error) {
    console.error("Get attendance summary error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
