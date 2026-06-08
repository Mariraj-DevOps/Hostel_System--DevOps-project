import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE } from '../config';
import { Users, Plus, Edit2, Trash2, Building2, MapPin, Key, Eye, EyeOff, Filter, X } from 'lucide-react';

interface Student {
  id: string;
  name: string;
  phone: string;
  admissionNo: string;
  guardianName: string;
  guardianContact: string;
  user: { email: string };
  hostel?: { id: string; name: string };
  room?: { id: string; number: string };
}

interface Hostel {
  id: string;
  name: string;
  rooms: Array<{ id: string; number: string; capacity: number; students: Student[] }>;
}

const Students = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [passwordStudent, setPasswordStudent] = useState<Student | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    hostelId: '',
    roomId: ''
  });
  const [passwordData, setPasswordData] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [filterHostelId, setFilterHostelId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      // For warden, only fetch students from their assigned hostel
      const studentsUrl = user?.role === 'WARDEN' 
        ? `${API_BASE}/students?hostelId=${user.warden?.hostelId || ''}`
        : `${API_BASE}/students`;

      const [studentsRes, hostelsRes] = await Promise.all([
        fetch(studentsUrl, { headers }),
        fetch(`${API_BASE}/hostels`, { headers })
      ]);

      if (!studentsRes.ok) throw new Error('Failed to fetch students');
      if (!hostelsRes.ok) throw new Error('Failed to fetch hostels');

      const studentsData = await studentsRes.json();
      const hostelsData = await hostelsRes.json();

      setStudents(studentsData);
      setHostels(hostelsData);
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    try {
      const token = localStorage.getItem('token');
      const url = editingStudent 
        ? `${API_BASE}/students/${editingStudent.id}`
        : `${API_BASE}/students`;
      
      const method = editingStudent ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to save student');
      }

      await fetchData();
      setShowModal(false);
      setEditingStudent(null);
      setFormData({ name: '', email: '', phone: '', hostelId: '', roomId: '' });
    } catch (error) {
      console.error('Error saving student:', error);
      setError(error.message);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/students/${passwordStudent?.id}/password`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          newPassword: passwordData.newPassword
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update password');
      }

      setShowPasswordModal(false);
      setPasswordStudent(null);
      setPasswordData({ newPassword: '', confirmPassword: '' });
      alert('Password updated successfully!');
    } catch (error) {
      console.error('Error updating password:', error);
      setError(error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this student?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/students/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to delete student');

      await fetchData();
    } catch (error) {
      console.error('Error deleting student:', error);
      setError('Failed to delete student');
    }
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      name: student.name,
      email: student.user.email,
      phone: student.phone || '',
      hostelId: student.hostel?.id || '',
      roomId: student.room?.id || ''
    });
    setShowModal(true);
    setError('');
  };

  const openPasswordModal = (student: Student) => {
    setPasswordStudent(student);
    setPasswordData({ newPassword: '', confirmPassword: '' });
    setShowPasswordModal(true);
    setError('');
  };

  const openDetailModal = (student: Student) => {
    setSelectedStudent(student);
    setShowDetailModal(true);
  };

  const getAvailableRooms = (hostelId: string) => {
    const hostel = hostels.find(h => h.id === hostelId);
    if (!hostel) return [];
    
    return hostel.rooms.filter(room => {
      const currentStudentInRoom = editingStudent && 
        editingStudent.room?.id === room.id;
      
      return currentStudentInRoom || room.students.length < room.capacity;
    });
  };

  // Filter students based on selected hostel and search term
  const filteredStudents = students.filter(student => {
    const matchesHostel = !filterHostelId || student.hostel?.id === filterHostelId;
    const matchesSearch = !searchTerm || 
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.admissionNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.user.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesHostel && matchesSearch;
  });

  // Get hostels available for the current user
  const availableHostels = user?.role === 'WARDEN' 
    ? hostels.filter(h => h.id === user.warden?.hostelId)
    : hostels;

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
          <h1 className="text-2xl font-bold text-orange-900">
            {user?.role === 'WARDEN' ? 'Students in My Hostel' : 'Students Management'}
          </h1>
          <p className="text-orange-700 mt-1">
            {user?.role === 'WARDEN' 
              ? 'View student details and information' 
              : 'Manage student records and room assignments'
            }
          </p>
        </div>
        
        {user?.role === 'ADMIN' && (
          <button
            onClick={() => {
              setEditingStudent(null);
              setFormData({ name: '', email: '', phone: '', hostelId: '', roomId: '' });
              setShowModal(true);
              setError('');
            }}
            className="flex items-center space-x-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all duration-200"
          >
            <Plus className="h-4 w-4" />
            <span>Add Student</span>
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-orange-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-orange-900 mb-1">Search Students</label>
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, admission no, or email..."
                className="w-full px-3 py-2 pl-9 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
              />
              <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-orange-500" />
            </div>
          </div>

          {/* Hostel Filter */}
          <div>
            <label className="block text-sm font-medium text-orange-900 mb-1">Filter by Hostel</label>
            <div className="flex space-x-2">
              <select
                value={filterHostelId}
                onChange={(e) => setFilterHostelId(e.target.value)}
                className="flex-1 px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
              >
                <option value="">All Hostels</option>
                {availableHostels.map(hostel => (
                  <option key={hostel.id} value={hostel.id}>{hostel.name}</option>
                ))}
              </select>
              {filterHostelId && (
                <button
                  onClick={() => setFilterHostelId('')}
                  className="p-2 text-orange-600 hover:bg-orange-100 rounded-lg"
                  title="Clear filter"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Results Count */}
          <div className="flex items-end">
            <p className="text-sm text-orange-700">
              Showing {filteredStudents.length} of {students.length} students
            </p>
          </div>
        </div>
      </div>

      {/* Students Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredStudents.map((student) => (
          <div key={student.id} className="bg-white rounded-lg shadow-sm border border-orange-200 p-6 hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <Users className="h-6 w-6 text-orange-600" />
              </div>
              <div className="flex space-x-2">
                {/* View Details Button - Always visible */}
                <button
                  onClick={() => openDetailModal(student)}
                  className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                  title="View Details"
                >
                  <Eye className="h-4 w-4" />
                </button>
                
                {/* Admin-only actions */}
                {user?.role === 'ADMIN' && (
                  <>
                    <button
                      onClick={() => openEditModal(student)}
                      className="p-2 text-orange-600 hover:bg-orange-100 rounded-lg transition-colors"
                      title="Edit Student"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => openPasswordModal(student)}
                      className="p-2 text-green-600 hover:bg-green-100 rounded-lg transition-colors"
                      title="Change Password"
                    >
                      <Key className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(student.id)}
                      className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                      title="Delete Student"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
            
            <h3 className="font-semibold text-orange-900 mb-2 text-lg">{student.name}</h3>
            <p className="text-sm text-orange-700 mb-1">{student.user.email}</p>
            {student.admissionNo && (
              <p className="text-sm text-gray-600 mb-2">Admission: {student.admissionNo}</p>
            )}
            {student.phone && (
              <p className="text-sm text-orange-700 mb-2">{student.phone}</p>
            )}
            
            <div className="space-y-2 text-sm mt-4">
              {student.hostel && (
                <div className="flex items-center space-x-2 text-orange-600">
                  <Building2 className="h-4 w-4" />
                  <span>{student.hostel.name}</span>
                </div>
              )}
              {student.room && (
                <div className="flex items-center space-x-2 text-orange-600">
                  <MapPin className="h-4 w-4" />
                  <span>Room {student.room.number}</span>
                </div>
              )}
            </div>

            {/* Guardian Info */}
            {(student.guardianName || student.guardianContact) && (
              <div className="mt-4 pt-4 border-t border-orange-100">
                <p className="text-xs text-gray-500 uppercase font-medium mb-1">Guardian</p>
                {student.guardianName && (
                  <p className="text-sm text-gray-700">{student.guardianName}</p>
                )}
                {student.guardianContact && (
                  <p className="text-sm text-gray-600">{student.guardianContact}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredStudents.length === 0 && (
        <div className="text-center py-12">
          <Users className="h-16 w-16 text-orange-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-orange-900 mb-2">No students found</h3>
          <p className="text-orange-700">
            {searchTerm || filterHostelId 
              ? 'Try adjusting your search or filter criteria'
              : 'No students available'
            }
          </p>
        </div>
      )}

      {/* Student Detail Modal */}
      {showDetailModal && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-orange-200 p-6 rounded-t-lg">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-orange-900">Student Details</h2>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="p-2 text-orange-600 hover:bg-orange-100 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Personal Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-orange-900 border-b pb-2">Personal Information</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-600">Full Name</label>
                    <p className="text-lg text-gray-900">{selectedStudent.name}</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-600">Email</label>
                    <p className="text-gray-900">{selectedStudent.user.email}</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-600">Phone</label>
                    <p className="text-gray-900">{selectedStudent.phone || 'Not provided'}</p>
                  </div>
                  
                  {selectedStudent.admissionNo && (
                    <div>
                      <label className="block text-sm font-medium text-gray-600">Admission Number</label>
                      <p className="text-gray-900">{selectedStudent.admissionNo}</p>
                    </div>
                  )}
                </div>

                {/* Hostel Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-orange-900 border-b pb-2">Hostel Information</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-600">Hostel</label>
                    <p className="text-gray-900">
                      {selectedStudent.hostel ? (
                        <span className="flex items-center space-x-2">
                          <Building2 className="h-4 w-4" />
                          <span>{selectedStudent.hostel.name}</span>
                        </span>
                      ) : 'Not assigned'}
                    </p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-600">Room</label>
                    <p className="text-gray-900">
                      {selectedStudent.room ? (
                        <span className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4" />
                          <span>Room {selectedStudent.room.number}</span>
                        </span>
                      ) : 'Not assigned'}
                    </p>
                  </div>
                </div>

                {/* Guardian Information */}
                {(selectedStudent.guardianName || selectedStudent.guardianContact) && (
                  <div className="md:col-span-2 space-y-4">
                    <h3 className="text-lg font-semibold text-orange-900 border-b pb-2">Guardian Information</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedStudent.guardianName && (
                        <div>
                          <label className="block text-sm font-medium text-gray-600">Guardian Name</label>
                          <p className="text-gray-900">{selectedStudent.guardianName}</p>
                        </div>
                      )}
                      
                      {selectedStudent.guardianContact && (
                        <div>
                          <label className="block text-sm font-medium text-gray-600">Guardian Contact</label>
                          <p className="text-gray-900">{selectedStudent.guardianContact}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons for Admin */}
              {user?.role === 'ADMIN' && (
                <div className="flex justify-end space-x-3 mt-6 pt-6 border-t">
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      openEditModal(selectedStudent);
                    }}
                    className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                  >
                    Edit Student
                  </button>
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      openPasswordModal(selectedStudent);
                    }}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    Change Password
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Student Modal (Admin only) */}
      {showModal && user?.role === 'ADMIN' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold text-orange-900 mb-4">
              {editingStudent ? 'Edit Student' : 'Add New Student'}
            </h2>
            
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-4">
                {error}
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                  required
                  disabled={!!editingStudent}
                />
                {!editingStudent && (
                  <p className="text-xs text-orange-600 mt-1">
                    Default password: Student@123
                  </p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Hostel</label>
                <select
                  value={formData.hostelId}
                  onChange={(e) => setFormData({ ...formData, hostelId: e.target.value, roomId: '' })}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                >
                  <option value="">Select Hostel</option>
                  {hostels.map(hostel => (
                    <option key={hostel.id} value={hostel.id}>{hostel.name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Room</label>
                <select
                  value={formData.roomId}
                  onChange={(e) => setFormData({ ...formData, roomId: e.target.value })}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                  disabled={!formData.hostelId}
                >
                  <option value="">Select Room</option>
                  {getAvailableRooms(formData.hostelId).map(room => (
                    <option key={room.id} value={room.id}>
                      Room {room.number} ({room.students.length}/{room.capacity})
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setError('');
                  }}
                  className="px-4 py-2 text-orange-700 hover:bg-orange-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg hover:shadow-lg transition-all duration-200"
                >
                  {editingStudent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal (Admin only) */}
      {showPasswordModal && passwordStudent && user?.role === 'ADMIN' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold text-orange-900 mb-4">
              Change Password for {passwordStudent.name}
            </h2>
            
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded mb-4">
                {error}
              </div>
            )}
            
            <form onSubmit={handlePasswordUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                    className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50 pr-10"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-orange-600"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50 pr-10"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-orange-600"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                <p className="text-sm text-orange-700">
                  <strong>Note:</strong> The student will need to use this new password to login.
                  Make sure to communicate the new password securely.
                </p>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setError('');
                  }}
                  className="px-4 py-2 text-orange-700 hover:bg-orange-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:shadow-lg transition-all duration-200"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Students;