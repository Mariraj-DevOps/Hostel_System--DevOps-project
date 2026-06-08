import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE } from '../config';
import { BarChart3, Building2, Users, Calendar, MessageSquare } from 'lucide-react';

interface HostelReport {
  id: string;
  name: string;
  location: string;
  totalStudents: number;
  totalRooms: number;
  occupiedRooms: number;
  totalCapacity: number;
  totalComplaints: number;
  pendingComplaints: number;
}

interface AttendanceReport {
  [hostelName: string]: {
    [date: string]: {
      date: string;
      present: number;
      absent: number;
      leave: number;
    };
  };
}

const Reports = () => {
  const { user } = useAuth();
  const [hostelReports, setHostelReports] = useState<HostelReport[]>([]);
  const [attendanceReports, setAttendanceReports] = useState<AttendanceReport>({});
  const [loading, setLoading] = useState(true);
  const [selectedDays, setSelectedDays] = useState(7);

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;
    fetchReports();
  }, [user, selectedDays]);

  const fetchReports = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      const [hostelRes, attendanceRes] = await Promise.all([
        fetch(`${API_BASE}/reports/hostels`, { headers }),
        fetch(`${API_BASE}/reports/attendance?days=${selectedDays}`, { headers })
      ]);

      const hostelData = await hostelRes.json();
      const attendanceData = await attendanceRes.json();

      setHostelReports(hostelData);
      setAttendanceReports(attendanceData);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'ADMIN') {
    return (
      <div className="text-center py-12">
        <p className="text-orange-700">Access denied. Admin role required.</p>
      </div>
    );
  }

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
          <h1 className="text-2xl font-bold text-orange-900">Reports Dashboard</h1>
          <p className="text-orange-700 mt-1">Comprehensive reports and analytics</p>
        </div>
        <div className="flex items-center space-x-2">
          <Calendar className="h-5 w-5 text-orange-600" />
          <select
            value={selectedDays}
            onChange={(e) => setSelectedDays(parseInt(e.target.value))}
            className="px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </div>
      </div>

      {/* Hostel Reports */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-orange-900">Hostel Overview</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {hostelReports.map((hostel) => (
            <div key={hostel.id} className="bg-white rounded-lg shadow-sm border border-orange-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Building2 className="h-6 w-6 text-orange-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-orange-900">{hostel.name}</h3>
                    <p className="text-sm text-orange-600">{hostel.location}</p>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-orange-50 rounded-lg p-3">
                  <div className="flex items-center space-x-2 mb-1">
                    <Users className="h-4 w-4 text-orange-600" />
                    <span className="text-sm font-medium text-orange-900">Students</span>
                  </div>
                  <div className="text-2xl font-bold text-orange-900">{hostel.totalStudents}</div>
                </div>
                
                <div className="bg-orange-50 rounded-lg p-3">
                  <div className="flex items-center space-x-2 mb-1">
                    <Building2 className="h-4 w-4 text-orange-600" />
                    <span className="text-sm font-medium text-orange-900">Rooms</span>
                  </div>
                  <div className="text-2xl font-bold text-orange-900">
                    {hostel.occupiedRooms}/{hostel.totalRooms}
                  </div>
                </div>
                
                <div className="bg-orange-50 rounded-lg p-3">
                  <div className="flex items-center space-x-2 mb-1">
                    <BarChart3 className="h-4 w-4 text-orange-600" />
                    <span className="text-sm font-medium text-orange-900">Occupancy</span>
                  </div>
                  <div className="text-2xl font-bold text-orange-900">
                    {Math.round((hostel.totalStudents / hostel.totalCapacity) * 100)}%
                  </div>
                </div>
                
                <div className="bg-orange-50 rounded-lg p-3">
                  <div className="flex items-center space-x-2 mb-1">
                    <MessageSquare className="h-4 w-4 text-orange-600" />
                    <span className="text-sm font-medium text-orange-900">Complaints</span>
                  </div>
                  <div className="text-2xl font-bold text-orange-900">
                    <span className="text-red-600">{hostel.pendingComplaints}</span>
                    <span className="text-lg text-orange-700">/{hostel.totalComplaints}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Attendance Reports */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-orange-900">
          Attendance Report - Last {selectedDays} days
        </h2>
        
        {Object.keys(attendanceReports).length === 0 ? (
          <div className="bg-white rounded-lg border border-orange-200 p-8 text-center">
            <BarChart3 className="h-12 w-12 text-orange-300 mx-auto mb-4" />
            <p className="text-orange-600">No attendance data available for the selected period</p>
          </div>
        ) : (
          Object.entries(attendanceReports).map(([hostelName, dates]) => (
            <div key={hostelName} className="bg-white rounded-lg shadow-sm border border-orange-200 p-6">
              <h3 className="font-semibold text-orange-900 mb-4">{hostelName}</h3>
              
              <div className="space-y-2">
                {Object.values(dates)
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .map((dayData) => (
                    <div key={dayData.date} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                      <div className="font-medium text-orange-900">
                        {new Date(dayData.date).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </div>
                      
                      <div className="flex space-x-4 text-sm">
                        <div className="flex items-center space-x-1">
                          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                          <span className="text-green-700">Present: {dayData.present}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                          <span className="text-red-700">Absent: {dayData.absent}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                          <span className="text-yellow-700">Leave: {dayData.leave}</span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Reports;