import express from 'express';
import { authenticateToken, requireAdmin, prisma } from '@hostel/shared';

const router = express.Router();

// Get hostel-wise reports (Admin only)
router.get('/hostels', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const hostels = await prisma.hostel.findMany({
      include: {
        students: true,
        rooms: { include: { students: true } },
        complaints: true
      }
    });

    const reports = hostels.map(hostel => ({
      id: hostel.id,
      name: hostel.name,
      location: hostel.location,
      totalStudents: hostel.students.length,
      totalRooms: hostel.rooms.length,
      occupiedRooms: hostel.rooms.filter(room => room.students.length > 0).length,
      totalCapacity: hostel.rooms.reduce((sum, room) => sum + room.capacity, 0),
      totalComplaints: hostel.complaints.length,
      pendingComplaints: hostel.complaints.filter(c => c.status === 'PENDING').length
    }));

    res.json(reports);
  } catch (error) {
    console.error('Get hostel reports error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get attendance reports (Admin only)
router.get('/attendance', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const daysAgo = new Date();
    daysAgo.setDate(daysAgo.getDate() - parseInt(days));
    daysAgo.setHours(0, 0, 0, 0);

    const attendance = await prisma.attendance.findMany({
      where: {
        date: { gte: daysAgo }
      },
      include: {
        student: {
          include: { hostel: true }
        }
      }
    });

    // Group by hostel and date
    const reports = attendance.reduce((acc, record) => {
      const hostelName = record.student.hostel?.name || 'No Hostel';
      const dateKey = record.date.toISOString().split('T')[0];
      
      if (!acc[hostelName]) {
        acc[hostelName] = {};
      }
      
      if (!acc[hostelName][dateKey]) {
        acc[hostelName][dateKey] = { date: dateKey, present: 0, absent: 0, leave: 0 };
      }
      
      acc[hostelName][dateKey][record.status.toLowerCase()]++;
      return acc;
    }, {});

    res.json(reports);
  } catch (error) {
    console.error('Get attendance reports error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;