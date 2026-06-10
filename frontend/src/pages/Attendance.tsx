import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE } from '../config';
import {
  UserCheck,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Eye,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface AttendanceRecord {
  id: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LEAVE';
  student: {
    id: string;
    name: string;
    admissionNo: string;
    hostel?: {
      id: string;
      name: string;
    };
    roomNumber?: string;
  };
  createdAt: string;
}

interface Student {
  id: string;
  name: string;
  admissionNo: string;
  hostel?: {
    id: string;
    name: string;
  };
  roomNumber?: string;
}

interface Hostel {
  id: string;
  name: string;
  location?: string;
}

const Attendance = () => {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedHostel, setSelectedHostel] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const [showMarkModal, setShowMarkModal] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<'PRESENT' | 'ABSENT' | 'LEAVE'>('PRESENT');

  const [modalHostelFilter, setModalHostelFilter] = useState('');

  const [showReport, setShowReport] = useState(false);
  const [reportRange, setReportRange] = useState(7);
  const [reportData, setReportData] = useState<AttendanceRecord[]>([]);
  const [groupedReportData, setGroupedReportData] = useState<{
    [date: string]: { date: string; records: AttendanceRecord[] };
  }>({});
  const [expandedDates, setExpandedDates] = useState(new Set<string>());
  const [reportLoading, setReportLoading] = useState(false);

  // Helpers
  const token = useMemo(() => localStorage.getItem('token'), []);
  const isAdminOrWarden = user?.role === 'ADMIN' || user?.role === 'WARDEN';

  // Initial fetch
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        if (user?.role === 'ADMIN') {
          await Promise.all([fetchHostels(), fetchAttendanceForDay(), fetchStudentsForHostel()]);
        } else if (user?.role === 'WARDEN') {
          // For wardens, auto-set their assigned hostel
          if (user.warden?.hostelId) {
            setSelectedHostel(user.warden.hostelId);
          }
          await Promise.all([fetchHostels(), fetchAttendanceForDay(), fetchStudentsForHostel()]);
        } else {
          // Student
          await fetchAttendanceForDay();
        }
      } finally {
        setLoading(false);
      }
    };
    // run once user is present
    if (user) init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Refetch attendance when date/hostel changes
  useEffect(() => {
    if (!user) return;
    if (!selectedDate) return;
    fetchAttendanceForDay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, selectedHostel]);

  // Refetch students when hostel changes (Admin/Warden only)
  useEffect(() => {
    if (!user) return;
    if (!isAdminOrWarden) return;
    if (!selectedHostel) {
      setStudents([]);
      return;
    }
    fetchStudentsForHostel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedHostel]);

  // Fetch attendance for a specific date/hostel
  const fetchAttendanceForDay = async () => {
    try {
      let url = `${API_BASE}/attendance`;
      const params = new URLSearchParams();
      if (selectedDate) params.append('date', selectedDate);
      if (selectedHostel) params.append('hostelId', selectedHostel);
      const finalUrl = params.toString() ? `${url}?${params.toString()}` : url;

      const response = await fetch(finalUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const data = await response.json();
        setAttendance(data);
      } else {
        setAttendance([]);
      }
    } catch (e) {
      console.error('Error fetching attendance:', e);
      setAttendance([]);
    }
  };

  // Fetch students for the selected hostel
  const fetchStudentsForHostel = async () => {
    try {
      let url = `${API_BASE}/students`;
      const params = new URLSearchParams();
      if (selectedHostel) params.append('hostelId', selectedHostel);
      const finalUrl = params.toString() ? `${url}?${params.toString()}` : url;

      const response = await fetch(finalUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const data = await response.json();
        setStudents(data);
      } else {
        setStudents([]);
      }
    } catch (e) {
      console.error('Error fetching students:', e);
      setStudents([]);
    }
  };

  // Fetch hostels and default select first if none selected
  const fetchHostels = async () => {
    try {
      const response = await fetch(`${API_BASE}/hostels`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const data: Hostel[] = await response.json();
        setHostels(data);
        if (data.length > 0 && !selectedHostel) {
          setSelectedHostel(data[0].id);
        }
      } else {
        setHostels([]);
      }
    } catch (e) {
      console.error('Error fetching hostels:', e);
      setHostels([]);
    }
  };

  // Mark attendance
  const markAttendance = async (studentId: string, status: 'PRESENT' | 'ABSENT' | 'LEAVE') => {
    try {
      const response = await fetch(`${API_BASE}/attendance`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId,
          date: selectedDate,
          status,
        }),
      });
      if (response.ok) {
        await fetchAttendanceForDay();
        setShowMarkModal(false);
      }
    } catch (e) {
      console.error('Error marking attendance:', e);
    }
  };

  const handleQuickMark = async () => {
    if (!selectedStudentId) return;
    await markAttendance(selectedStudentId, selectedStatus);
  };

  // Report
  const groupReportDataByDate = (data: AttendanceRecord[]) => {
    const grouped: { [date: string]: { date: string; records: AttendanceRecord[] } } = {};
    data.forEach((record) => {
      const dateStr = new Date(record.date).toISOString().split('T')[0];
      if (!grouped[dateStr]) {
        grouped[dateStr] = { date: record.date, records: [] };
      }
      grouped[dateStr].records.push(record);
    });
    return grouped;
  };

  const handleViewReport = async () => {
    const hostelToUse = user?.role === 'WARDEN' ? user.warden?.hostelId : selectedHostel;
    
    if (!hostelToUse) {
      const message = user?.role === 'WARDEN' 
        ? 'You are not assigned to any hostel'
        : 'Please select a hostel to view report';
      alert(message);
      return;
    }
    setReportLoading(true);
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - reportRange);

      const params = new URLSearchParams({
        from: startDate.toISOString().split('T')[0],
        to: endDate.toISOString().split('T')[0],
        hostelId: hostelToUse,
      });
      const response = await fetch(`${API_BASE}/attendance?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const data: AttendanceRecord[] = await response.json();
        setReportData(data);
        const grouped = groupReportDataByDate(data);
        setGroupedReportData(grouped);
        setExpandedDates(new Set(Object.keys(grouped).sort().reverse()));
        setShowReport(true);
      } else {
        setReportData([]);
        setGroupedReportData({});
        setExpandedDates(new Set());
        setShowReport(true);
      }
    } catch (e) {
      console.error('Error fetching report:', e);
    } finally {
      setReportLoading(false);
    }
  };

  // UI helpers
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PRESENT':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'ABSENT':
        return <XCircle className="h-5 w-5 text-red-600" />;
      case 'LEAVE':
        return <Clock className="h-5 w-5 text-yellow-600" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PRESENT':
        return 'bg-green-100 text-green-800';
      case 'ABSENT':
        return 'bg-red-100 text-red-800';
      case 'LEAVE':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredAttendance = attendance.filter(
    (record) =>
      record.student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.student.admissionNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (record.student.roomNumber &&
        record.student.roomNumber.toLowerCase().includes(searchTerm.toLowerCase())),
  );

  const isToday = () => {
    const today = new Date().toISOString().split('T')[0];
    return selectedDate === today;
  };

  // FIXED: Properly compare dates by normalizing both to ISO string format
  const getStudentsWithoutAttendance = () => {
    return students.filter(
      (student) =>
        !attendance.some((record) => {
          // Normalize both dates to ISO string format for comparison
          const recordDate = new Date(record.date).toISOString().split('T')[0];
          const selectedDateNormalized = new Date(selectedDate).toISOString().split('T')[0];
          return record.student.id === student.id && recordDate === selectedDateNormalized;
        }),
    );
  };

  const getFilteredStudentsForModal = () => {
    const base = getStudentsWithoutAttendance();
    const hostelFilterToUse = modalHostelFilter || selectedHostel;
    if (!hostelFilterToUse) return base;
    return base.filter((s) => s.hostel?.id === hostelFilterToUse);
  };

  const calculateReportStats = () => {
    if (!reportData.length) return null;
    const totalRecords = reportData.length;
    const presentCount = reportData.filter((r) => r.status === 'PRESENT').length;
    const absentCount = reportData.filter((r) => r.status === 'ABSENT').length;
    const leaveCount = reportData.filter((r) => r.status === 'LEAVE').length;
    return {
      totalRecords,
      presentCount,
      absentCount,
      leaveCount,
      presentPercentage: totalRecords > 0 ? ((presentCount / totalRecords) * 100).toFixed(1) : '0',
      absentPercentage: totalRecords > 0 ? ((absentCount / totalRecords) * 100).toFixed(1) : '0',
      leavePercentage: totalRecords > 0 ? ((leaveCount / totalRecords) * 100).toFixed(1) : '0',
    };
  };

  const stats = calculateReportStats();

  const getDateRangeText = () => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - reportRange);
    return `${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()}`;
  };

  const getSelectedHostelName = () => {
    if (!selectedHostel) return '';
    const hostel = hostels.find((h) => h.id === selectedHostel);
    return hostel ? hostel.name : '';
  };

  const getModalHostelName = () => {
    if (!modalHostelFilter && !selectedHostel) return 'All Hostels';
    const hostelIdToUse = modalHostelFilter || selectedHostel;
    const hostel = hostels.find((h) => h.id === hostelIdToUse);
    return hostel ? hostel.name : 'All Hostels';
  };

  const openMarkModal = () => {
    const hostelToUse = user?.role === 'WARDEN' ? user.warden?.hostelId : selectedHostel;
    
    if (!hostelToUse) {
      const message = user?.role === 'WARDEN' 
        ? 'You are not assigned to any hostel'
        : 'Please select a hostel first';
      alert(message);
      return;
    }
    setSelectedStudentId('');
    setSelectedStatus('PRESENT');
    setModalHostelFilter(hostelToUse);
    setShowMarkModal(true);
  };

  const toggleDateExpansion = (dateStr: string) => {
    const next = new Set(expandedDates);
    if (next.has(dateStr)) next.delete(dateStr);
    else next.add(dateStr);
    setExpandedDates(next);
  };

  const toggleAllDates = () => {
    if (expandedDates.size === Object.keys(groupedReportData).length) {
      setExpandedDates(new Set());
    } else {
      setExpandedDates(new Set(Object.keys(groupedReportData).sort().reverse()));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-orange-300 border-t-orange-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-orange-900">Attendance Management</h1>
          <p className="text-orange-700 mt-1">
            {user?.role === 'STUDENT' 
              ? 'View your attendance history' 
              : user?.role === 'WARDEN'
              ? `Manage attendance for ${user.warden?.hostel?.name || 'your assigned hostel'}`
              : 'Mark and view student attendance'
            }
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Calendar className="h-5 w-5 text-orange-600" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
            />
          </div>
          {isAdminOrWarden && (
            <>
              <button
                onClick={handleViewReport}
                disabled={reportLoading || (user?.role === 'WARDEN' && !user.warden?.hostelId)}
                className="flex items-center space-x-2 bg-gradient-to-r from-blue-500 to-purple-500 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all duration-200 disabled:opacity-50"
              >
                <Eye className="h-4 w-4" />
                <span>{reportLoading ? 'Loading...' : 'View Report'}</span>
              </button>
              <button
                onClick={openMarkModal}
                disabled={user?.role === 'WARDEN' && !user.warden?.hostelId}
                className="flex items-center space-x-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all duration-200 disabled:opacity-50"
              >
                <UserCheck className="h-4 w-4" />
                <span>Mark Attendance</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Search and Report Controls */}
      {isAdminOrWarden && (
        <div className="bg-white rounded-lg shadow-sm border border-orange-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Show hostel selector only for admin */}
            {user?.role === 'ADMIN' && (
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Select Hostel</label>
                <select
                  value={selectedHostel}
                  onChange={(e) => setSelectedHostel(e.target.value)}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                >
                  <option value="">Select a hostel</option>
                  {hostels.map((hostel) => (
                    <option key={hostel.id} value={hostel.id}>
                      {hostel.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            
            {/* Show assigned hostel info for warden */}
            {user?.role === 'WARDEN' && (
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Assigned Hostel</label>
                <div className="w-full px-3 py-2 bg-orange-100 border border-orange-200 rounded-lg text-orange-800 font-medium">
                  {user.warden?.hostel?.name || 'No hostel assigned'}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-orange-900 mb-1">Search Students</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-orange-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search by name, admission no, or room..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                />
              </div>
            </div>

            {showReport && (
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Report Range</label>
                <select
                  value={reportRange}
                  onChange={(e) => setReportRange(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                >
                  <option value={7}>Last 7 days</option>
                  <option value={15}>Last 15 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={90}>Last 90 days</option>
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Report View */}
      {showReport && (
        <div className="bg-white rounded-lg shadow-sm border border-orange-200">
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-bold text-orange-900">
                  Attendance Report - {getSelectedHostelName()} - Last {reportRange} Days
                </h2>
                <p className="text-orange-600 text-sm mt-1">{getDateRangeText()}</p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={toggleAllDates}
                  className="px-3 py-2 text-orange-700 bg-orange-100 rounded-lg hover:bg-orange-200 transition-colors"
                >
                  {expandedDates.size === Object.keys(groupedReportData).length ? 'Collapse All' : 'Expand All'}
                </button>
                <button
                  onClick={() => setShowReport(false)}
                  className="px-3 py-2 text-orange-700 bg-orange-100 rounded-lg hover:bg-orange-200 transition-colors"
                >
                  Close Report
                </button>
              </div>
            </div>

            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <div className="text-2xl font-bold text-green-600">{stats.presentCount}</div>
                  <div className="text-green-800 font-medium">Present</div>
                  <div className="text-green-600 text-sm">{stats.presentPercentage}%</div>
                </div>
                <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                  <div className="text-2xl font-bold text-red-600">{stats.absentCount}</div>
                  <div className="text-red-800 font-medium">Absent</div>
                  <div className="text-red-600 text-sm">{stats.absentPercentage}%</div>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                  <div className="text-2xl font-bold text-yellow-600">{stats.leaveCount}</div>
                  <div className="text-yellow-800 font-medium">On Leave</div>
                  <div className="text-yellow-600 text-sm">{stats.leavePercentage}%</div>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="text-2xl font-bold text-blue-600">{stats.totalRecords}</div>
                  <div className="text-blue-800 font-medium">Total Records</div>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {Object.keys(groupedReportData)
                .sort()
                .reverse()
                .map((dateStr) => {
                  const dateData = groupedReportData[dateStr];
                  const isExpanded = expandedDates.has(dateStr);
                  const date = new Date(dateData.date);
                  const today = new Date();
                  const yesterday = new Date(today);
                  yesterday.setDate(yesterday.getDate() - 1);

                  let dateLabel = date.toLocaleDateString();
                  if (date.toDateString() === today.toDateString()) {
                    dateLabel = 'Today';
                  } else if (date.toDateString() === yesterday.toDateString()) {
                    dateLabel = 'Yesterday';
                  }

                  return (
                    <div key={dateStr} className="border border-orange-200 rounded-lg">
                      <div
                        className="bg-orange-50 px-4 py-3 cursor-pointer hover:bg-orange-100 transition-colors"
                        onClick={() => toggleDateExpansion(dateStr)}
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex items-center space-x-3">
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-orange-600" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-orange-600" />
                            )}
                            <h3 className="font-semibold text-orange-900">
                              {dateLabel} ({date.toLocaleDateString()})
                            </h3>
                            <span className="bg-orange-100 text-orange-800 text-xs px-2 py-1 rounded-full">
                              {dateData.records.length} records
                            </span>
                          </div>
                          <div className="flex space-x-4 text-sm text-orange-600">
                            <span>Present: {dateData.records.filter((r) => r.status === 'PRESENT').length}</span>
                            <span>Absent: {dateData.records.filter((r) => r.status === 'ABSENT').length}</span>
                            <span>Leave: {dateData.records.filter((r) => r.status === 'LEAVE').length}</span>
                          </div>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-4">
                          <div className="space-y-3">
                            {dateData.records.map((record) => (
                              <div key={record.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                                <div className="flex items-center space-x-4">
                                  <div className="w-10 h-10 bg-orange-200 rounded-full flex items-center justify-center">
                                    <span className="text-sm font-medium text-orange-900">{record.student.name[0]}</span>
                                  </div>
                                  <div>
                                    <p className="font-medium text-orange-900">{record.student.name}</p>
                                    <div className="flex items-center space-x-4 text-sm text-orange-600">
                                      <span>{record.student.admissionNo}</span>
                                      {record.student.roomNumber && <span>Room {record.student.roomNumber}</span>}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center space-x-3">
                                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(record.status)}`}>
                                    {record.status}
                                  </span>
                                  {getStatusIcon(record.status)}
                                  <span className="text-sm text-orange-600">{new Date(record.createdAt).toLocaleTimeString()}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>

            {Object.keys(groupedReportData).length === 0 && (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-orange-300 mx-auto mb-4" />
                <p className="text-orange-600">
                  No attendance records found for {getSelectedHostelName()} in the last {reportRange} days
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Attendance Records - Only show when not viewing report */}
      {!showReport && (
        <div className="bg-white rounded-lg shadow-sm border border-orange-200">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-orange-900 mb-4">
              Attendance for{' '}
              {new Date(selectedDate).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
              {selectedHostel && ` - ${getSelectedHostelName()}`}
            </h2>

            {filteredAttendance.length === 0 ? (
              <div className="text-center py-8">
                <UserCheck className="h-12 w-12 text-orange-300 mx-auto mb-4" />
                <p className="text-orange-600">
                  {isToday() ? 'No attendance records found for today' : 'No attendance records found for the selected date'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAttendance.map((record) => (
                  <div key={record.id} className="flex items-center justify-between p-4 bg-orange-50 rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-orange-200 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-orange-900">{record.student.name[0]}</span>
                      </div>
                      <div>
                        <p className="font-medium text-orange-900">{record.student.name}</p>
                        <div className="flex items-center space-x-4 text-sm text-orange-600">
                          <span>{record.student.admissionNo}</span>
                          {record.student.hostel && <span>{record.student.hostel.name}</span>}
                          {record.student.roomNumber && <span>Room {record.student.roomNumber}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(record.status)}`}>
                        {record.status}
                      </span>
                      {getStatusIcon(record.status)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mark Attendance Modal */}
      {showMarkModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold text-orange-900 mb-4">Mark Attendance</h2>
            <p className="text-orange-600 text-sm mb-4">Date: {new Date(selectedDate).toLocaleDateString()}</p>

            <div className="space-y-4">
              {/* Show hostel filter only for admin users */}
              {user?.role === 'ADMIN' && (
                <div>
                  <label className="block text-sm font-medium text-orange-900 mb-1">Filter by Hostel</label>
                  <select
                    value={modalHostelFilter}
                    onChange={(e) => setModalHostelFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                  >
                    <option value="">All Hostels</option>
                    {hostels.map((hostel) => (
                      <option key={hostel.id} value={hostel.id}>
                        {hostel.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* For warden users, show hostel info instead of filter */}
              {user?.role === 'WARDEN' && (
                <div>
                  <label className="block text-sm font-medium text-orange-900 mb-1">Hostel</label>
                  <div className="w-full px-3 py-2 bg-orange-100 border border-orange-200 rounded-lg text-orange-800 font-medium">
                    {user.warden?.hostel?.name || 'No hostel assigned'}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Student</label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                >
                  <option value="">Select Student</option>
                  {getFilteredStudentsForModal().map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} - {student.admissionNo}
                      {student.hostel && ` - ${student.hostel.name}`}
                      {student.roomNumber && ` - Room ${student.roomNumber}`}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-orange-600 mt-1">
                  Showing {getFilteredStudentsForModal().length} students from {getModalHostelName()} without attendance for{' '}
                  {new Date(selectedDate).toLocaleDateString()}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Status</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['PRESENT', 'ABSENT', 'LEAVE'] as const).map((status) => (
                    <button
                      key={status}
                      onClick={() => setSelectedStatus(status)}
                      className={`p-3 rounded-lg border text-center transition-colors ${
                        selectedStatus === status
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
                      }`}
                    >
                      <div className="flex flex-col items-center space-y-1">
                        {getStatusIcon(status)}
                        <span className="text-xs font-medium">{status}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowMarkModal(false)}
                  className="px-4 py-2 text-orange-700 hover:bg-orange-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleQuickMark}
                  className="px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg hover:shadow-lg transition-all duration-200"
                  disabled={!selectedStudentId}
                >
                  Mark Attendance
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;