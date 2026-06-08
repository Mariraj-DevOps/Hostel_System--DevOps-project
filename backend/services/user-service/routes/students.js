import express from 'express';
import bcrypt from 'bcryptjs';
import { authenticateToken, requireAdmin, requireAdminOrWarden, prisma } from '@hostel/shared';

const router = express.Router();

// Helper function to build student query based on user role
function buildStudentQuery(user, hostelId) {
  // For students: only their own record
  if (user.role === 'STUDENT') {
    if (!user.student) return { id: 'NONE' };
    return { id: user.student.id };
  }

  // For admin: can see all students or filter by hostel
  if (user.role === 'ADMIN') {
    if (hostelId) return { hostelId };
    return {}; // All students
  }

  // For warden: only students from their assigned hostel
  if (user.role === 'WARDEN') {
    // First check if warden has an assigned hostel
    if (!user.warden || !user.warden.hostelId) {
      return { id: 'NONE' }; // No access if warden has no assigned hostel
    }
    
    // If hostelId parameter is provided, must match warden's assigned hostel
    if (hostelId && hostelId !== user.warden.hostelId) {
      return { id: 'NONE' }; // No access to other hostels
    }
    
    // Return students from warden's assigned hostel
    return { hostelId: user.warden.hostelId };
  }

  return { id: 'NONE' };
}

// Get students with role-based access
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { hostelId } = req.query;
    const user = req.user;

    // Build the where clause based on user role
    const where = buildStudentQuery(user, hostelId);

    // If no access, return empty array
    if (where.id === 'NONE') {
      return res.json([]);
    }

    const students = await prisma.student.findMany({
      where,
      include: {
        user: { select: { email: true, role: true } },
        hostel: true,
        room: true
      },
      orderBy: { name: 'asc' }
    });

    res.json(students);
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ... rest of your existing code (create, update, delete operations - admin only)
// Create student (Admin only - keep existing)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, email, phone, hostelId, roomId } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email required' });
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Check if room has capacity
    if (roomId) {
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: { students: true }
      });

      if (!room) {
        return res.status(400).json({ error: 'Room not found' });
      }

      if (room.students.length >= room.capacity) {
        return res.status(400).json({ error: 'Room is at full capacity' });
      }
    }

    // Hash default password
    const hashedPassword = await bcrypt.hash('Student@123', 10);

    // Create user and student in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create user
      const user = await tx.user.create({
        data: {
          email: email.toLowerCase().trim(),
          password: hashedPassword,
          role: 'STUDENT'
        }
      });

      // Create student
      const student = await tx.student.create({
        data: {
          name: name.trim(),
          phone: phone?.trim(),
          userId: user.id,
          hostelId: hostelId || null,
          roomId: roomId || null
        },
        include: {
          user: { select: { email: true, role: true } },
          hostel: true,
          room: true
        }
      });

      return student;
    });

    res.status(201).json(result);
  } catch (error) {
    console.error('Create student error:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update student (Admin only - keep existing)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, hostelId, roomId } = req.body;

    // Check if student exists
    const existingStudent = await prisma.student.findUnique({
      where: { id },
      include: { room: true }
    });

    if (!existingStudent) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Check room capacity if changing room
    if (roomId && existingStudent.roomId !== roomId) {
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: { students: true }
      });

      if (!room) {
        return res.status(400).json({ error: 'Room not found' });
      }

      if (room.students.length >= room.capacity) {
        return res.status(400).json({ error: 'Room is at full capacity' });
      }
    }

    const student = await prisma.student.update({
      where: { id },
      data: { 
        name: name?.trim(), 
        phone: phone?.trim(), 
        hostelId: hostelId || null, 
        roomId: roomId || null 
      },
      include: { 
        hostel: true, 
        room: true, 
        user: { select: { email: true, role: true } } 
      }
    });

    res.json(student);
  } catch (error) {
    console.error('Update student error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete student (Admin only - keep existing)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if student exists
    const student = await prisma.student.findUnique({
      where: { id },
      include: { user: true }
    });

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Delete student and user in a transaction
    await prisma.$transaction(async (tx) => {
      // Delete student first (due to foreign key constraints)
      await tx.student.delete({
        where: { id }
      });

      // Then delete user
      await tx.user.delete({
        where: { id: student.userId }
      });
    });

    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    console.error('Delete student error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update student password (Admin only - keep existing)
router.put('/:id/password', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    // Check if student exists
    const student = await prisma.student.findUnique({
      where: { id },
      include: { user: true }
    });

    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update user password
    await prisma.user.update({
      where: { id: student.userId },
      data: { password: hashedPassword }
    });

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Update password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;