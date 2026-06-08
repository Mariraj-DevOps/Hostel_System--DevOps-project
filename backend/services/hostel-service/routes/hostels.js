import express from 'express';
import { authenticateToken, requireAdmin, prisma } from '@hostel/shared';

const router = express.Router();

// Get all hostels
router.get('/', authenticateToken, async (req, res) => {
  try {
    const hostels = await prisma.hostel.findMany({
      include: {
        rooms: { 
          include: { 
            students: true 
          } 
        },
        students: true
      }
    });
    res.json(hostels);
  } catch (error) {
    console.error('Get hostels error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create hostel (Admin only)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, location } = req.body;

    if (!name || !location) {
      return res.status(400).json({ error: 'Name and location required' });
    }

    const hostel = await prisma.hostel.create({
      data: { name, location }
    });

    res.status(201).json(hostel);
  } catch (error) {
    console.error('Create hostel error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update hostel (Admin only)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, location } = req.body;

    const hostel = await prisma.hostel.update({
      where: { id },
      data: { name, location }
    });

    res.json(hostel);
  } catch (error) {
    console.error('Update hostel error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete hostel (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.hostel.delete({
      where: { id }
    });

    res.json({ message: 'Hostel deleted successfully' });
  } catch (error) {
    console.error('Delete hostel error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get rooms for hostel
router.get('/:id/rooms', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const rooms = await prisma.room.findMany({
      where: { hostelId: id },
      include: { students: true }
    });

    res.json(rooms);
  } catch (error) {
    console.error('Get rooms error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create room (Admin only)
router.post('/:id/rooms', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id: hostelId } = req.params;
    const { number, capacity } = req.body;

    if (!number || !capacity) {
      return res.status(400).json({ error: 'Room number and capacity required' });
    }

    const room = await prisma.room.create({
      data: {
        number,
        capacity: parseInt(capacity),
        hostelId
      },
      include: { students: true }
    });

    res.status(201).json(room);
  } catch (error) {
    console.error('Create room error:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Room number already exists in this hostel' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update room (Admin only) - NEW ENDPOINT
router.put('/:hostelId/rooms/:roomId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { hostelId, roomId } = req.params;
    const { number, capacity } = req.body;

    if (!number || !capacity) {
      return res.status(400).json({ error: 'Room number and capacity required' });
    }

    // Verify the room belongs to the specified hostel
    const existingRoom = await prisma.room.findFirst({
      where: { 
        id: roomId,
        hostelId: hostelId
      }
    });

    if (!existingRoom) {
      return res.status(404).json({ error: 'Room not found in this hostel' });
    }

    const room = await prisma.room.update({
      where: { id: roomId },
      data: {
        number,
        capacity: parseInt(capacity)
      },
      include: { students: true }
    });

    res.json(room);
  } catch (error) {
    console.error('Update room error:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Room number already exists in this hostel' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete room (Admin only) - NEW ENDPOINT
router.delete('/:hostelId/rooms/:roomId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { hostelId, roomId } = req.params;

    // Verify the room belongs to the specified hostel
    const existingRoom = await prisma.room.findFirst({
      where: { 
        id: roomId,
        hostelId: hostelId
      },
      include: { students: true }
    });

    if (!existingRoom) {
      return res.status(404).json({ error: 'Room not found in this hostel' });
    }

    // Check if room has students assigned
    if (existingRoom.students.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete room with assigned students. Please reassign students first.' 
      });
    }

    await prisma.room.delete({
      where: { id: roomId }
    });

    res.json({ message: 'Room deleted successfully' });
  } catch (error) {
    console.error('Delete room error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;