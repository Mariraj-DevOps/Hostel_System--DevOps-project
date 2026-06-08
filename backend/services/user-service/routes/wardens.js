import express from 'express';
import bcrypt from 'bcryptjs';
import { authenticateToken, requireAdmin, prisma } from '@hostel/shared';

const router = express.Router();

// Get all wardens (Admin only)
router.get('/', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const wardens = await prisma.warden.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            createdAt: true
          }
        },
        hostel: {
          select: {
            id: true,
            name: true,
            location: true
          }
        }
      }
    });

    res.json(wardens);
  } catch (error) {
    console.error('Error fetching wardens:', error);
    res.status(500).json({ error: 'Failed to fetch wardens' });
  }
});

// Get single warden (Admin only)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const warden = await prisma.warden.findUnique({
      where: { id: req.params.id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            createdAt: true
          }
        },
        hostel: {
          select: {
            id: true,
            name: true,
            location: true
          }
        }
      }
    });

    if (!warden) {
      return res.status(404).json({ error: 'Warden not found' });
    }

    res.json(warden);
  } catch (error) {
    console.error('Error fetching warden:', error);
    res.status(500).json({ error: 'Failed to fetch warden' });
  }
});

// Create new warden (Admin only)
router.post('/', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { name, email, phone, hostelId, password } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Hash password (default: Warden@123)
    const defaultPassword = password || 'Warden@123';
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    // Create user and warden in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          role: 'WARDEN'
        }
      });

      const warden = await tx.warden.create({
        data: {
          name,
          phone: phone || null,
          userId: user.id,
          hostelId: hostelId || null
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              role: true,
              createdAt: true
            }
          },
          hostel: {
            select: {
              id: true,
              name: true,
              location: true
            }
          }
        }
      });

      return warden;
    });

    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating warden:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Failed to create warden' });
  }
});

// Update warden (Admin only)
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { name, email, phone, hostelId } = req.body;
    const wardenId = req.params.id;

    // Check if warden exists
    const existingWarden = await prisma.warden.findUnique({
      where: { id: wardenId },
      include: { user: true }
    });

    if (!existingWarden) {
      return res.status(404).json({ error: 'Warden not found' });
    }

    // Check if email is taken by another user
    if (email && email !== existingWarden.user.email) {
      const emailExists = await prisma.user.findUnique({
        where: { email }
      });

      if (emailExists) {
        return res.status(400).json({ error: 'Email already exists' });
      }
    }

    // Update in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update user if email changed
      if (email && email !== existingWarden.user.email) {
        await tx.user.update({
          where: { id: existingWarden.userId },
          data: { email }
        });
      }

      // Update warden
      const warden = await tx.warden.update({
        where: { id: wardenId },
        data: {
          name: name || existingWarden.name,
          phone: phone || existingWarden.phone,
          hostelId: hostelId === '' ? null : (hostelId || existingWarden.hostelId)
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              role: true,
              createdAt: true
            }
          },
          hostel: {
            select: {
              id: true,
              name: true,
              location: true
            }
          }
        }
      });

      return warden;
    });

    res.json(result);
  } catch (error) {
    console.error('Error updating warden:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Failed to update warden' });
  }
});

// Update warden password (Admin only)
router.put('/:id/password', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { newPassword } = req.body;
    const wardenId = req.params.id;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    // Check if warden exists
    const warden = await prisma.warden.findUnique({
      where: { id: wardenId },
      include: { user: true }
    });

    if (!warden) {
      return res.status(404).json({ error: 'Warden not found' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await prisma.user.update({
      where: { id: warden.userId },
      data: { password: hashedPassword }
    });

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error updating warden password:', error);
    res.status(500).json({ error: 'Failed to update password' });
  }
});

// Delete warden (Admin only)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const wardenId = req.params.id;

    // Check if warden exists
    const warden = await prisma.warden.findUnique({
      where: { id: wardenId }
    });

    if (!warden) {
      return res.status(404).json({ error: 'Warden not found' });
    }

    // Delete warden (this will cascade delete the user due to onDelete: Cascade)
    await prisma.warden.delete({
      where: { id: wardenId }
    });

    res.json({ message: 'Warden deleted successfully' });
  } catch (error) {
    console.error('Error deleting warden:', error);
    res.status(500).json({ error: 'Failed to delete warden' });
  }
});

export default router;