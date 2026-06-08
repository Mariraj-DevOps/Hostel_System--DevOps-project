import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { API_BASE } from '../config';
import { 
  Users, 
  Building2, 
  MessageSquare, 
  Calendar,
  UserCheck,
  ChevronRight,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Clock,
  Activity,
  FileText,
  ClipboardList,
  User,
  Mail,
  Phone,
  DoorOpen,
  PhoneCall,
  Shield,
  MapPin,
  Star,
  Award,
  BarChart3,
  UserPlus,
  Home,
  Target,
  Zap,
  BookOpen,
  GraduationCap,
  Bell,
  Settings
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      if (user?.role === 'ADMIN') {
        const [studentsRes, hostelsRes, complaintsRes, wardensRes, attendanceRes] = await Promise.all([
          fetch(`${API_BASE}/students`, { headers }),
          fetch(`${API_BASE}/hostels`, { headers }),
          fetch(`${API_BASE}/complaints`, { headers }),
          fetch(`${API_BASE}/wardens`, { headers }),
          fetch(`${API_BASE}/attendance/summary`, { headers })
        ]);

        const students = await studentsRes.json();
        const hostels = await hostelsRes.json();
        const complaints = await complaintsRes.json();
        const wardens = await wardensRes.json();
        const attendanceSummary = await attendanceRes.json();

        // Handle case where complaints might be an object instead of array
        const complaintsArray = Array.isArray(complaints) ? complaints : 
                               complaints.complaints ? complaints.complaints : 
                               complaints.data ? complaints.data : [];

        const totalRooms = hostels.reduce((sum, hostel) => sum + hostel.rooms.length, 0);
        const pendingComplaints = complaintsArray.filter(c => c.status === 'PENDING');
        const assignedWardens = wardens.filter(w => w.hostelId);
        const unassignedWardens = wardens.filter(w => !w.hostelId);
        const todayAttendance = attendanceSummary[0] || { present: 0, absent: 0, leave: 0 };

        setStats({
          totalStudents: students.length,
          totalHostels: hostels.length,
          totalRooms,
          totalWardens: wardens.length,
          assignedWardens: assignedWardens.length,
          unassignedWardens: unassignedWardens.length,
          pendingComplaints: pendingComplaints.length,
          todayPresent: todayAttendance.present || 0,
          todayAbsent: todayAttendance.absent || 0,
          recentComplaints: complaintsArray.slice(0, 3)
        });
      } else if (user?.role === 'WARDEN') {
        const wardenHostelId = user.warden?.hostelId;
        const [complaintsRes, attendanceRes, studentsRes] = await Promise.all([
          fetch(`${API_BASE}/complaints`, { headers }),
          fetch(`${API_BASE}/attendance/summary${wardenHostelId ? `?hostelId=${wardenHostelId}` : ''}`, { headers }),
          fetch(`${API_BASE}/students${wardenHostelId ? `?hostelId=${wardenHostelId}` : ''}`, { headers })
        ]);

        const complaints = await complaintsRes.json();
        const attendanceSummary = await attendanceRes.json();
        const students = await studentsRes.json();

        // Handle case where complaints might be an object instead of array
        const complaintsArray = Array.isArray(complaints) ? complaints : 
                               complaints.complaints ? complaints.complaints : 
                               complaints.data ? complaints.data : [];

        const todayAttendance = attendanceSummary[0] || { present: 0, absent: 0, leave: 0 };
        const totalStudents = Array.isArray(students) ? students.length : 0;
        const attendanceRate = totalStudents > 0 ? Math.round((todayAttendance.present / totalStudents) * 100) : 0;

        setStats({
          totalStudents,
          pendingComplaints: complaintsArray.filter(c => c.status === 'PENDING').length,
          todayPresent: todayAttendance.present || 0,
          todayAbsent: todayAttendance.absent || 0,
          todayLeave: todayAttendance.leave || 0,
          attendanceRate,
          recentComplaints: complaintsArray.slice(0, 3),
          myHostel: user.warden?.hostel || null
        });
      } else if (user?.role === 'STUDENT') {
        // FIX: Use the /students endpoint which will return only the current student's data
        const [studentsRes, attendanceRes, complaintsRes] = await Promise.all([
          fetch(`${API_BASE}/students`, { headers }),
          fetch(`${API_BASE}/attendance`, { headers }),
          fetch(`${API_BASE}/complaints`, { headers })
        ]);

        const students = await studentsRes.json();
        const attendance = await attendanceRes.json();
        const complaints = await complaintsRes.json();

        // Handle different response structures
        const studentsArray = Array.isArray(students) ? students : 
                             students.students ? students.students : 
                             students.data ? students.data : [];
        
        // Since student role only gets their own data, take the first student
        const profile = studentsArray.length > 0 ? studentsArray[0] : {};

        const attendanceArray = Array.isArray(attendance) ? attendance : 
                               attendance.attendance ? attendance.attendance : 
                               attendance.data ? attendance.data : [];
        const complaintsArray = Array.isArray(complaints) ? complaints : 
                               complaints.complaints ? complaints.complaints : 
                               complaints.data ? complaints.data : [];

        // Filter complaints for current student only
        const studentComplaints = complaintsArray.filter(complaint => 
          complaint.studentId === (user.studentId || user.id) ||
          complaint.student?.id === (user.studentId || user.id)
        );

        const thisWeekAttendance = attendanceArray.filter(a => {
          if (!a.date) return false;
          const date = new Date(a.date);
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          return date >= weekAgo;
        });

        const thisMonthAttendance = attendanceArray.filter(a => {
          if (!a.date) return false;
          const date = new Date(a.date);
          const monthAgo = new Date();
          monthAgo.setDate(monthAgo.getDate() - 30);
          return date >= monthAgo;
        });

        const presentCount = thisWeekAttendance.filter(a => a.status === 'PRESENT').length;
        const monthlyPresentCount = thisMonthAttendance.filter(a => a.status === 'PRESENT').length;
        const attendanceRate = thisWeekAttendance.length > 0 ? Math.round((presentCount / thisWeekAttendance.length) * 100) : 0;
        const monthlyAttendanceRate = thisMonthAttendance.length > 0 ? Math.round((monthlyPresentCount / thisMonthAttendance.length) * 100) : 0;

        setStats({
          profile,
          recentAttendance: attendanceArray.slice(0, 7),
          recentComplaints: studentComplaints.slice(0, 3),
          myAttendance: presentCount,
          monthlyAttendance: monthlyPresentCount,
          totalAttendance: thisWeekAttendance.length,
          monthlyTotalAttendance: thisMonthAttendance.length,
          attendanceRate,
          monthlyAttendanceRate,
          pendingComplaints: studentComplaints.filter(c => c.status === 'PENDING').length,
          resolvedComplaints: studentComplaints.filter(c => c.status === 'RESOLVED').length,
          totalComplaints: studentComplaints.length
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      // Set default stats to prevent complete failure
      setStats({
        profile: { name: user?.email || 'Student' },
        recentComplaints: [],
        recentAttendance: [],
        myAttendance: 0,
        monthlyAttendance: 0,
        myComplaints: 0,
        totalAttendance: 0,
        monthlyTotalAttendance: 0,
        attendanceRate: 0,
        monthlyAttendanceRate: 0,
        pendingComplaints: 0,
        resolvedComplaints: 0,
        totalComplaints: 0
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (user?.role === 'ADMIN' || user?.role === 'WARDEN') {
    return <AdminWardenDashboard user={user} stats={stats} navigate={navigate} />;
  }

  return <StudentDashboard user={user} stats={stats} navigate={navigate} />;
};

const AdminWardenDashboard = ({ user, stats, navigate }) => {
  const adminStats = [
    {
      name: 'Total Students',
      value: stats.totalStudents || 0,
      icon: Users,
      bgGradient: 'from-orange-500 to-red-500',
      description: 'Registered students',
      onClick: () => navigate('/students')
    },
    {
      name: 'Total Wardens',
      value: stats.totalWardens || 0,
      icon: Shield,
      bgGradient: 'from-blue-500 to-purple-500',
      description: `${stats.assignedWardens || 0} assigned, ${stats.unassignedWardens || 0} unassigned`,
      onClick: () => navigate('/wardens')
    },
    {
      name: 'Total Hostels',
      value: stats.totalHostels || 0,
      icon: Building2,
      bgGradient: 'from-emerald-500 to-green-500',
      description: `${stats.totalRooms || 0} total rooms`,
      onClick: () => navigate('/hostels')
    },
    {
      name: 'Today Attendance',
      value: stats.todayPresent || 0,
      icon: UserCheck,
      bgGradient: 'from-amber-500 to-yellow-500',
      description: `${stats.todayAbsent || 0} absent`,
      onClick: () => navigate('/attendance')
    }
  ];

  const wardenStats = [
    {
      name: 'My Students',
      value: stats.totalStudents || 0,
      icon: Users,
      bgGradient: 'from-orange-500 to-red-500',
      description: user.warden?.hostel?.name || 'No hostel assigned',
      onClick: () => navigate('/students')
    },
    {
      name: 'Today Present',
      value: stats.todayPresent || 0,
      icon: UserCheck,
      bgGradient: 'from-emerald-500 to-green-500',
      description: `${stats.attendanceRate || 0}% attendance rate`,
      onClick: () => navigate('/attendance')
    },
    {
      name: 'Today Absent',
      value: stats.todayAbsent || 0,
      icon: AlertCircle,
      bgGradient: 'from-red-500 to-pink-500',
      description: `${stats.todayLeave || 0} on leave`,
      onClick: () => navigate('/attendance')
    },
    {
      name: 'Pending Issues',
      value: stats.pendingComplaints || 0,
      icon: MessageSquare,
      bgGradient: 'from-amber-500 to-orange-500',
      description: 'Need attention',
      onClick: () => navigate('/complaints')
    }
  ];

  const statsToShow = user.role === 'ADMIN' ? adminStats : wardenStats;

  const adminQuickActions = [
    {
      name: 'Manage Wardens',
      description: 'Add, edit, and assign wardens',
      icon: Shield,
      bgGradient: 'from-blue-500 to-purple-500',
      textColor: 'text-white',
      onClick: () => navigate('/wardens')
    },
    {
      name: 'Student Overview',
      description: 'View all students across hostels',
      icon: Users,
      bgGradient: 'from-orange-500 to-red-500',
      textColor: 'text-white',
      onClick: () => navigate('/students')
    },
    {
      name: 'Hostel Management',
      description: 'Manage hostels and room allocations',
      icon: Building2,
      bgGradient: 'from-emerald-500 to-green-500',
      textColor: 'text-white',
      onClick: () => navigate('/hostels')
    },
    {
      name: 'System Reports',
      description: 'Analytics and detailed reports',
      icon: BarChart3,
      bgGradient: 'from-purple-500 to-indigo-500',
      textColor: 'text-white',
      onClick: () => navigate('/reports')
    }
  ];

  const wardenQuickActions = [
    {
      name: 'Mark Attendance',
      description: 'Mark daily attendance for students',
      icon: UserCheck,
      bgGradient: 'from-emerald-500 to-green-500',
      textColor: 'text-white',
      onClick: () => navigate('/attendance')
    },
    {
      name: 'Handle Complaints',
      description: 'Review and resolve student issues',
      icon: MessageSquare,
      bgGradient: 'from-amber-500 to-orange-500',
      textColor: 'text-white',
      onClick: () => navigate('/complaints')
    },
    {
      name: 'View Students',
      description: 'Manage students in your hostel',
      icon: Users,
      bgGradient: 'from-orange-500 to-red-500',
      textColor: 'text-white',
      onClick: () => navigate('/students')
    }
  ];

  const quickActions = user.role === 'ADMIN' ? adminQuickActions : wardenQuickActions;

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 p-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center mb-8 space-y-4 lg:space-y-0">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
            {user?.role === 'ADMIN' ? 'Admin Dashboard' : user?.role === 'WARDEN' ? 'Warden Dashboard' : 'Dashboard'}
          </h1>
          <p className="text-gray-600 mt-1">
            Welcome back, {user?.warden?.name || user?.student?.name || user?.email}
          </p>
          {user?.role === 'WARDEN' && (
            <div className="flex items-center space-x-2 mt-2">
              <MapPin className="h-4 w-4 text-orange-500" />
              <span className="text-sm text-orange-700 font-medium">
                {user.warden?.hostel?.name ? `Managing ${user.warden.hostel.name}` : 'No hostel assigned'}
              </span>
              {user.warden?.hostel?.location && (
                <span className="text-sm text-gray-500">• {user.warden.hostel.location}</span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center space-x-4">
          <div className="bg-white bg-opacity-90 backdrop-blur-sm rounded-xl px-4 py-3 shadow-lg border border-orange-200">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg ${
                user?.role === 'ADMIN' ? 'bg-gradient-to-r from-blue-500 to-purple-500' :
                user?.role === 'WARDEN' ? 'bg-gradient-to-r from-orange-500 to-red-500' :
                'bg-gradient-to-r from-emerald-500 to-green-500'
              }`}>
                {user?.role === 'ADMIN' ? <Star className="h-4 w-4 text-white" /> :
                 user?.role === 'WARDEN' ? <Shield className="h-4 w-4 text-white" /> :
                 <User className="h-4 w-4 text-white" />}
              </div>
              <div>
                <p className="text-sm text-gray-500">Current Role</p>
                <p className="font-semibold text-gray-800 capitalize">{user?.role?.toLowerCase()}</p>
              </div>
            </div>
          </div>
          <div className="bg-white bg-opacity-90 backdrop-blur-sm rounded-xl px-4 py-3 shadow-lg border border-orange-200">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500">
                <Calendar className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Today</p>
                <p className="font-semibold text-gray-800 text-sm">
                  {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statsToShow.map((stat) => {
          const Icon = stat.icon;
          return (
            <div 
              key={stat.name} 
              className="bg-white bg-opacity-90 backdrop-blur-sm rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-orange-200 cursor-pointer hover:scale-[1.02] group"
              onClick={stat.onClick}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.bgGradient} shadow-lg group-hover:scale-110 transition-transform duration-200`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-800 group-hover:text-orange-600 transition-colors">
                    {stat.value}
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-800 mb-1">{stat.name}</h3>
                <p className="text-xs text-gray-600">{stat.description}</p>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-100">
                <div className="flex items-center text-xs text-orange-600 group-hover:text-orange-700">
                  <span>View details</span>
                  <ChevronRight className="h-3 w-3 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Activity Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Complaints */}
        <div className="bg-white bg-opacity-80 backdrop-blur-sm rounded-2xl p-6 shadow-md border border-white border-opacity-60">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-800">Recent Complaints</h2>
            <button 
              className="text-sm text-orange-600 flex items-center hover:text-orange-800 transition-colors"
              onClick={() => navigate('/complaints')}
            >
              View all <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-4">
            {stats.recentComplaints?.map((complaint, index) => (
              <div key={complaint.id || index} className="flex items-start p-4 rounded-xl bg-gradient-to-r from-orange-50 to-amber-50 hover:from-orange-100 hover:to-amber-100 transition-all duration-300 border border-orange-100">
                <div className="bg-orange-100 p-2 rounded-lg mr-4">
                  <MessageSquare className="h-5 w-5 text-orange-600" />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <h4 className="font-medium text-gray-800">{complaint.title || 'No Title'}</h4>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      complaint.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                      complaint.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {complaint.status ? complaint.status.replace('_', ' ') : 'UNKNOWN'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{complaint.student?.name || 'Unknown Student'}</p>
                  <p className="text-xs text-gray-500 mt-2">
                    {complaint.createdAt || complaint.date ? 
                      new Date(complaint.createdAt || complaint.date).toLocaleDateString() : 
                      'Unknown date'
                    }
                  </p>
                </div>
              </div>
            )) || <p className="text-center text-gray-500 py-4">No recent complaints</p>}
            {stats.recentComplaints?.length === 0 && (
              <p className="text-center text-gray-500 py-4">No recent complaints</p>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white bg-opacity-90 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-orange-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <h2 className="text-xl font-semibold text-gray-800">Quick Actions</h2>
            </div>
          </div>
          <div className="space-y-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <div 
                  key={action.name}
                  className={`group flex items-center p-4 rounded-xl bg-gradient-to-r ${action.bgGradient} hover:shadow-lg transition-all duration-300 cursor-pointer ${action.textColor} hover:scale-[1.02]`}
                  onClick={action.onClick}
                >
                  <div className="bg-white bg-opacity-20 p-3 rounded-xl mr-4 group-hover:bg-opacity-30 transition-all">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold">{action.name}</h4>
                    <p className="text-sm opacity-90 mt-1">{action.description}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 opacity-70 group-hover:translate-x-1 transition-transform" />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const StudentDashboard = ({ user, stats, navigate }) => {
  const profile = stats.profile || {};
  
  // Safely access nested properties with comprehensive fallbacks
  const hostelName = profile.hostel?.name || profile.hostelName || profile.hostel || 'Not assigned';
  const roomNumber = profile.room?.number || profile.room?.roomNo || profile.roomNumber || profile.room || 'Not assigned';
  const studentEmail = profile.user?.email || profile.email || user?.email || 'N/A';
  const studentPhone = profile.phone || profile.contact || 'N/A';
  const admissionNo = profile.admissionNo || profile.admissionNumber || 'N/A';
  const course = profile.course || profile.department || 'Not specified';

  const studentStats = [
    {
      name: 'Weekly Attendance',
      value: `${stats.attendanceRate || 0}%`,
      icon: UserCheck,
      bgGradient: 'from-emerald-500 to-green-500',
      description: `${stats.myAttendance || 0}/${stats.totalAttendance || 0} days present`,
      onClick: () => navigate('/attendance')
    },
    {
      name: 'Monthly Attendance',
      value: `${stats.monthlyAttendanceRate || 0}%`,
      icon: Calendar,
      bgGradient: 'from-blue-500 to-purple-500',
      description: `${stats.monthlyAttendance || 0}/${stats.monthlyTotalAttendance || 0} days present`,
      onClick: () => navigate('/attendance')
    },
    {
      name: 'Active Complaints',
      value: stats.pendingComplaints || 0,
      icon: MessageSquare,
      bgGradient: 'from-amber-500 to-orange-500',
      description: `${stats.resolvedComplaints || 0} resolved`,
      onClick: () => navigate('/complaints')
    },
    {
      name: 'Profile Complete',
      value: (profile.name && studentEmail) ? '100%' : 'Incomplete',
      icon: User,
      bgGradient: 'from-orange-500 to-red-500',
      description: 'Update your information',
      onClick: () => navigate('/profile')
    }
  ];

  const studentQuickActions = [
    {
      name: 'View Attendance',
      description: 'Check your attendance records',
      icon: UserCheck,
      bgGradient: 'from-emerald-500 to-green-500',
      textColor: 'text-white',
      onClick: () => navigate('/attendance')
    },
    {
      name: 'Raise Complaint',
      description: 'Report issues or concerns',
      icon: MessageSquare,
      bgGradient: 'from-amber-500 to-orange-500',
      textColor: 'text-white',
      onClick: () => navigate('/complaints')
    },
    {
      name: 'My Profile',
      description: 'Update personal information',
      icon: User,
      bgGradient: 'from-orange-500 to-red-500',
      textColor: 'text-white',
      onClick: () => navigate('/profile')
    },
    {
      name: 'Hostel Info',
      description: 'View hostel rules and facilities',
      icon: Building2,
      bgGradient: 'from-blue-500 to-purple-500',
      textColor: 'text-white',
      onClick: () => navigate('/hostel-info')
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 p-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center mb-8 space-y-4 lg:space-y-0">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
            Student Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Welcome back, {profile.name || user?.email}
          </p>
          <div className="flex items-center space-x-2 mt-2">
            <MapPin className="h-4 w-4 text-orange-500" />
            <span className="text-sm text-orange-700 font-medium">
              {hostelName} • Room {roomNumber}
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <div className="bg-white bg-opacity-90 backdrop-blur-sm rounded-xl px-4 py-3 shadow-lg border border-orange-200">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-gradient-to-r from-emerald-500 to-green-500">
                <GraduationCap className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Student ID</p>
                <p className="font-semibold text-gray-800 text-sm">{admissionNo}</p>
              </div>
            </div>
          </div>
          <div className="bg-white bg-opacity-90 backdrop-blur-sm rounded-xl px-4 py-3 shadow-lg border border-orange-200">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500">
                <Calendar className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Today</p>
                <p className="font-semibold text-gray-800 text-sm">
                  {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {studentStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div 
              key={stat.name} 
              className="bg-white bg-opacity-90 backdrop-blur-sm rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-orange-200 cursor-pointer hover:scale-[1.02] group"
              onClick={stat.onClick}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.bgGradient} shadow-lg group-hover:scale-110 transition-transform duration-200`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-800 group-hover:text-orange-600 transition-colors">
                    {stat.value}
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-800 mb-1">{stat.name}</h3>
                <p className="text-xs text-gray-600">{stat.description}</p>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-100">
                <div className="flex items-center text-xs text-orange-600 group-hover:text-orange-700">
                  <span>View details</span>
                  <ChevronRight className="h-3 w-3 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Content Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-1">
          <div className="bg-white bg-opacity-90 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-orange-200">
            <div className="flex items-center space-x-3 mb-6">
              <div className="p-2 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg">
                <User className="h-5 w-5 text-white" />
              </div>
              <h2 className="text-xl font-semibold text-gray-800">My Profile</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-3 p-3 bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl">
                <Mail className="h-4 w-4 text-orange-600" />
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-medium text-gray-800">{studentEmail}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-3 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl">
                <Phone className="h-4 w-4 text-blue-600" />
                <div>
                  <p className="text-sm text-gray-500">Phone</p>
                  <p className="font-medium text-gray-800">{studentPhone}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-3 bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl">
                <Building2 className="h-4 w-4 text-emerald-600" />
                <div>
                  <p className="text-sm text-gray-500">Hostel & Room</p>
                  <p className="font-medium text-gray-800">{hostelName} • {roomNumber}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-3 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl">
                <BookOpen className="h-4 w-4 text-purple-600" />
                <div>
                  <p className="text-sm text-gray-500">Course</p>
                  <p className="font-medium text-gray-800">{course}</p>
                </div>
              </div>
            </div>
            
            <button 
              className="w-full mt-6 bg-gradient-to-r from-orange-500 to-red-500 text-white py-3 rounded-xl font-medium hover:from-orange-600 hover:to-red-600 transition-all duration-300 flex items-center justify-center space-x-2"
              onClick={() => navigate('/profile')}
            >
              <Settings className="h-4 w-4" />
              <span>Edit Profile</span>
            </button>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Actions */}
          <div className="bg-white bg-opacity-90 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-orange-200">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg">
                  <Zap className="h-5 w-5 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-gray-800">Quick Actions</h2>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {studentQuickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <div 
                    key={action.name}
                    className={`group flex items-center p-4 rounded-xl bg-gradient-to-r ${action.bgGradient} hover:shadow-lg transition-all duration-300 cursor-pointer ${action.textColor} hover:scale-[1.02]`}
                    onClick={action.onClick}
                  >
                    <div className="bg-white bg-opacity-20 p-3 rounded-xl mr-4 group-hover:bg-opacity-30 transition-all">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-sm">{action.name}</h4>
                      <p className="text-xs opacity-90 mt-1">{action.description}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 opacity-70 group-hover:translate-x-1 transition-transform" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Activity Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Recent Complaints */}
            <div className="bg-white bg-opacity-80 backdrop-blur-sm rounded-2xl p-6 shadow-md border border-white border-opacity-60">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800">My Complaints</h3>
                <button 
                  className="text-sm text-orange-600 flex items-center hover:text-orange-800 transition-colors"
                  onClick={() => navigate('/complaints')}
                >
                  View all <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3">
                {stats.recentComplaints?.map((complaint, index) => (
                  <div key={complaint.id || index} className="p-3 bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl hover:from-orange-100 hover:to-amber-100 transition-all duration-300 border border-orange-100">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium text-gray-800 text-sm">{complaint.title || 'No Title'}</h4>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        complaint.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                        complaint.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {complaint.status ? complaint.status.replace('_', ' ') : 'UNKNOWN'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 line-clamp-2">{complaint.description || 'No description available'}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      {complaint.createdAt || complaint.date ? 
                        new Date(complaint.createdAt || complaint.date).toLocaleDateString() : 
                        'Unknown date'
                      }
                    </p>
                  </div>
                ))}
                {(!stats.recentComplaints || stats.recentComplaints.length === 0) && (
                  <p className="text-center text-gray-500 py-4 text-sm">No recent complaints</p>
                )}
              </div>
            </div>

            {/* Recent Attendance */}
            <div className="bg-white bg-opacity-80 backdrop-blur-sm rounded-2xl p-6 shadow-md border border-white border-opacity-60">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Recent Attendance</h3>
                <button 
                  className="text-sm text-orange-600 flex items-center hover:text-orange-800 transition-colors"
                  onClick={() => navigate('/attendance')}
                >
                  View all <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3">
                {stats.recentAttendance?.map((record, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-100">
                    <span className="text-sm text-gray-600">
                      {record.date ? 
                        new Date(record.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 
                        'Unknown date'
                      }
                    </span>
                    <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${
                      record.status === 'PRESENT' ? 'bg-green-100 text-green-800' :
                      record.status === 'ABSENT' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {record.status === 'PRESENT' && <CheckCircle className="w-3 h-3 mr-1" />}
                      {record.status === 'ABSENT' && <AlertCircle className="w-3 h-3 mr-1" />}
                      {record.status === 'LEAVE' && <Clock className="w-3 h-3 mr-1" />}
                      {record.status || 'UNKNOWN'}
                    </span>
                  </div>
                ))}
                {(!stats.recentAttendance || stats.recentAttendance.length === 0) && (
                  <p className="text-center text-gray-500 py-4 text-sm">No attendance records</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;