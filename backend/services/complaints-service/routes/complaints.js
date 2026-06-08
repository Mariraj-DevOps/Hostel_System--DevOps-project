import express from 'express';
import { authenticateToken, requireAdminOrWarden, prisma } from '@hostel/shared';

const router = express.Router();

// Get complaints
router.get('/', authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    let whereClause = {};

    // Students can only see their own complaints
    if (user.role === 'STUDENT') {
      if (!user.student) {
        return res.status(400).json({ error: 'Student record not found' });
      }
      whereClause.studentId = user.student.id;
    }

    const complaints = await prisma.complaint.findMany({
      where: whereClause,
      include: {
        student: {
          include: {
            user: { select: { email: true } },
            hostel: true,
            room: true
          }
        },
        hostel: true,
        room: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(complaints);
  } catch (error) {
    console.error('Get complaints error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create complaint (Students can file complaints)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    const { title, description, hostelId, roomId } = req.body;

    if (!title || !description || !hostelId) {
      return res.status(400).json({ error: 'Title, description, and hostel required' });
    }

    let studentId;
    if (user.role === 'STUDENT') {
      if (!user.student) {
        return res.status(400).json({ error: 'Student record not found' });
      }
      studentId = user.student.id;
    } else {
      return res.status(403).json({ error: 'Only students can file complaints' });
    }

    const complaint = await prisma.complaint.create({
      data: {
        title,
        description,
        studentId,
        hostelId,
        roomId
      },
      include: {
        student: { include: { user: { select: { email: true } } } },
        hostel: true,
        room: true
      }
    });

    res.status(201).json(complaint);
  } catch (error) {
    console.error('Create complaint error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update complaint status (Admin/Warden only)
router.patch('/:id/status', authenticateToken, requireAdminOrWarden, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['PENDING', 'IN_PROGRESS', 'FINISHED', 'CLOSED'].includes(status)) {
      return res.status(400).json({ error: 'Valid status required' });
    }

    const complaint = await prisma.complaint.update({
      where: { id },
      data: { status },
      include: {
        student: { include: { user: { select: { email: true } } } },
        hostel: true,
        room: true
      }
    });

    res.json(complaint);
  } catch (error) {
    console.error('Update complaint error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;