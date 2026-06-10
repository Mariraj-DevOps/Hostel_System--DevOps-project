import { PrismaClient } from '../shared/src/generated-client/index.js';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Hash passwords
  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const wardenPassword = await bcrypt.hash('Warden@123', 10);
  const studentPassword = await bcrypt.hash('Student@123', 10);

  // Create users
  const admin = await prisma.user.upsert({
    where: { email: 'admin@hostel.com' },
    update: {},
    create: {
      email: 'admin@hostel.com',
      password: adminPassword,
      role: 'ADMIN'
    }
  });

  // Create multiple wardens
  const warden1User = await prisma.user.upsert({
    where: { email: 'warden1@hostel.com' },
    update: {},
    create: {
      email: 'warden1@hostel.com',
      password: wardenPassword,
      role: 'WARDEN'
    }
  });

  const warden2User = await prisma.user.upsert({
    where: { email: 'warden2@hostel.com' },
    update: {},
    create: {
      email: 'warden2@hostel.com',
      password: wardenPassword,
      role: 'WARDEN'
    }
  });

  // Keep old warden for backward compatibility
  const warden = await prisma.user.upsert({
    where: { email: 'warden@hostel.com' },
    update: {},
    create: {
      email: 'warden@hostel.com',
      password: wardenPassword,
      role: 'WARDEN'
    }
  });

  // Create hostels
  const hostel1 = await prisma.hostel.upsert({
    where: { id: 'hostel1' },
    update: {},
    create: {
      id: 'hostel1',
      name: 'Sunrise Hostel',
      location: 'North Campus'
    }
  });

  const hostel2 = await prisma.hostel.upsert({
    where: { id: 'hostel2' },
    update: {},
    create: {
      id: 'hostel2',
      name: 'Moonlight Hostel',
      location: 'South Campus'
    }
  });

  // Create rooms
  const rooms = [
    { hostelId: hostel1.id, number: '101', capacity: 2 },
    { hostelId: hostel1.id, number: '102', capacity: 3 },
    { hostelId: hostel1.id, number: '103', capacity: 2 },
    { hostelId: hostel2.id, number: '201', capacity: 2 },
    { hostelId: hostel2.id, number: '202', capacity: 3 },
    { hostelId: hostel2.id, number: '203', capacity: 2 }
  ];

  const createdRooms = [];
  for (const room of rooms) {
    const createdRoom = await prisma.room.upsert({
      where: {
        hostelId_number: {
          hostelId: room.hostelId,
          number: room.number
        }
      },
      update: {},
      create: room
    });
    createdRooms.push(createdRoom);
  }

  // Create students
  const students = [
    { name: 'John Doe', email: 'john@hostel.com', hostelId: hostel1.id, roomId: createdRooms[0].id, phone: '1234567890' },
    { name: 'Jane Smith', email: 'jane@hostel.com', hostelId: hostel1.id, roomId: createdRooms[0].id, phone: '1234567891' },
    { name: 'Bob Johnson', email: 'bob@hostel.com', hostelId: hostel1.id, roomId: createdRooms[1].id, phone: '1234567892' },
    { name: 'Alice Brown', email: 'alice@hostel.com', hostelId: hostel2.id, roomId: createdRooms[3].id, phone: '1234567893' },
    { name: 'Charlie Wilson', email: 'charlie@hostel.com', hostelId: hostel2.id, roomId: createdRooms[3].id, phone: '1234567894' },
    { name: 'Demo Student', email: 'student@hostel.com', hostelId: hostel1.id, roomId: createdRooms[2].id, phone: '1234567895' }
  ];

  const createdStudents = [];
  for (const student of students) {
    try {
      const user = await prisma.user.upsert({
        where: { email: student.email },
        update: {},
        create: {
          email: student.email,
          password: studentPassword,
          role: 'STUDENT',
          student: {
            create: {
              name: student.name,
              phone: student.phone,
              hostelId: student.hostelId,
              roomId: student.roomId
            }
          }
        },
        include: { student: true }
      });
      createdStudents.push(user.student);
    } catch (error) {
      console.log(`Student ${student.email} already exists, skipping...`);
    }
  }

  // Create attendance records for last 7 days
  console.log('Creating attendance records...');
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    date.setHours(0, 0, 0, 0);

    for (const student of createdStudents) {
      if (student) {
        const status = Math.random() > 0.2 ? 'PRESENT' : (Math.random() > 0.5 ? 'ABSENT' : 'LEAVE');
        
        try {
          await prisma.attendance.upsert({
            where: {
              studentId_date: {
                studentId: student.id,
                date: date
              }
            },
            update: {},
            create: {
              studentId: student.id,
              date: date,
              status: status
            }
          });
        } catch (error) {
          // Skip if already exists
        }
      }
    }
  }

  // Create wardens with hostel assignments
  console.log('Creating wardens...');
  const warden1 = await prisma.warden.upsert({
    where: { userId: warden1User.id },
    update: {},
    create: {
      name: 'Alice Johnson',
      phone: '9876543210',
      userId: warden1User.id,
      hostelId: hostel1.id
    }
  });

  const warden2 = await prisma.warden.upsert({
    where: { userId: warden2User.id },
    update: {},
    create: {
      name: 'Bob Smith',
      phone: '9876543211',
      userId: warden2User.id,
      hostelId: hostel2.id
    }
  });

  // Create unassigned warden for demo
  const unassignedWarden = await prisma.warden.upsert({
    where: { userId: warden.id },
    update: {},
    create: {
      name: 'Charlie Brown',
      phone: '9876543212',
      userId: warden.id,
      hostelId: null // Unassigned
    }
  });

  // Create sample complaints
  console.log('Creating complaints...');
  const complaints = [
    {
      studentId: createdStudents[0]?.id,
      hostelId: hostel1.id,
      roomId: createdRooms[0].id,
      title: 'Water Leakage',
      description: 'There is water leakage in the bathroom ceiling',
      status: 'PENDING'
    },
    {
      studentId: createdStudents[1]?.id,
      hostelId: hostel1.id,
      roomId: createdRooms[0].id,
      title: 'Fan Not Working',
      description: 'The ceiling fan in our room is not working properly',
      status: 'IN_PROGRESS'
    },
    {
      studentId: createdStudents[3]?.id,
      hostelId: hostel2.id,
      roomId: createdRooms[3].id,
      title: 'WiFi Issues',
      description: 'WiFi connectivity is very poor in our room',
      status: 'FINISHED'
    }
  ];

  for (const complaint of complaints) {
    if (complaint.studentId) {
      try {
        await prisma.complaint.create({
          data: complaint
        });
      } catch (error) {
        console.log('Complaint already exists, skipping...');
      }
    }
  }

  console.log('✅ Database seeded successfully!');
  console.log('\n📧 Login Credentials:');
  console.log('Admin: admin@hostel.com / Admin@123');
  console.log('\n🛡️ Wardens:');
  console.log('Warden 1 (Sunrise Hostel): warden1@hostel.com / Warden@123');
  console.log('Warden 2 (Moonlight Hostel): warden2@hostel.com / Warden@123');
  console.log('Warden 3 (Unassigned): warden@hostel.com / Warden@123');
  console.log('\n🎓 Student: student@hostel.com / Student@123');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });