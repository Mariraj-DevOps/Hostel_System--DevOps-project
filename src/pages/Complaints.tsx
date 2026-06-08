import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE } from '../config';
import { MessageSquare, Plus, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface Complaint {
  id: string;
  title: string;
  description: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'FINISHED' | 'CLOSED';
  createdAt: string;
  student: {
    name: string;
    user: { email: string };
  };
  hostel: { name: string };
  room?: { number: string };
}

interface Hostel {
  id: string;
  name: string;
  rooms: Array<{ id: string; number: string }>;
}

const Complaints = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    hostelId: '',
    roomId: ''
  });

  useEffect(() => {
    fetchComplaints();
    if (user?.role === 'STUDENT') {
      fetchHostels();
    }
  }, [user]);

  const fetchComplaints = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/complaints`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setComplaints(data);
      }
    } catch (error) {
      console.error('Error fetching complaints:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHostels = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/hostels`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setHostels(data);
      }
    } catch (error) {
      console.error('Error fetching hostels:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/complaints`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        await fetchComplaints();
        setShowModal(false);
        setFormData({ title: '', description: '', hostelId: '', roomId: '' });
      }
    } catch (error) {
      console.error('Error creating complaint:', error);
    }
  };

  const updateComplaintStatus = async (id: string, status: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/complaints/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });

      if (response.ok) {
        await fetchComplaints();
      }
    } catch (error) {
      console.error('Error updating complaint status:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Clock className="h-5 w-5 text-yellow-600" />;
      case 'IN_PROGRESS':
        return <AlertCircle className="h-5 w-5 text-blue-600" />;
      case 'FINISHED':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'CLOSED':
        return <XCircle className="h-5 w-5 text-gray-600" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-800';
      case 'FINISHED':
        return 'bg-green-100 text-green-800';
      case 'CLOSED':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getAvailableRooms = (hostelId: string) => {
    const hostel = hostels.find(h => h.id === hostelId);
    return hostel ? hostel.rooms : [];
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
          <h1 className="text-2xl font-bold text-orange-900">Complaints Management</h1>
          <p className="text-orange-700 mt-1">
            {user?.role === 'STUDENT' ? 'File and track your complaints' : 'Manage student complaints'}
          </p>
        </div>
        {user?.role === 'STUDENT' && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center space-x-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all duration-200"
          >
            <Plus className="h-4 w-4" />
            <span>File Complaint</span>
          </button>
        )}
      </div>

      {/* Complaints List */}
      <div className="space-y-4">
        {complaints.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-orange-200">
            <MessageSquare className="h-12 w-12 text-orange-300 mx-auto mb-4" />
            <p className="text-orange-600">No complaints found</p>
            {user?.role === 'STUDENT' && (
              <button
                onClick={() => setShowModal(true)}
                className="mt-4 text-orange-600 hover:text-orange-800 font-medium"
              >
                File your first complaint
              </button>
            )}
          </div>
        ) : (
          complaints.map((complaint) => (
            <div key={complaint.id} className="bg-white rounded-lg shadow-sm border border-orange-200 p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                    <MessageSquare className="h-5 w-5 text-orange-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-orange-900">{complaint.title}</h3>
                    <div className="flex items-center space-x-4 text-sm text-orange-600 mt-1">
                      <span>{complaint.student.name}</span>
                      <span>{complaint.hostel.name}</span>
                      {complaint.room && <span>Room {complaint.room.number}</span>}
                      <span>{new Date(complaint.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(complaint.status)}`}>
                    {complaint.status.replace('_', ' ')}
                  </span>
                  {getStatusIcon(complaint.status)}
                </div>
              </div>
              
              <p className="text-orange-700 mb-4">{complaint.description}</p>
              
              {(user?.role === 'ADMIN' || user?.role === 'WARDEN') && (
                <div className="flex space-x-2">
                  <button
                    onClick={() => updateComplaintStatus(complaint.id, 'PENDING')}
                    className={`px-3 py-1 rounded text-sm transition-colors ${
                      complaint.status === 'PENDING' 
                        ? 'bg-yellow-500 text-white' 
                        : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                    }`}
                  >
                    Pending
                  </button>
                  <button
                    onClick={() => updateComplaintStatus(complaint.id, 'IN_PROGRESS')}
                    className={`px-3 py-1 rounded text-sm transition-colors ${
                      complaint.status === 'IN_PROGRESS' 
                        ? 'bg-blue-500 text-white' 
                        : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                    }`}
                  >
                    In Progress
                  </button>
                  <button
                    onClick={() => updateComplaintStatus(complaint.id, 'FINISHED')}
                    className={`px-3 py-1 rounded text-sm transition-colors ${
                      complaint.status === 'FINISHED' 
                        ? 'bg-green-500 text-white' 
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}
                  >
                    Finished
                  </button>
                  <button
                    onClick={() => updateComplaintStatus(complaint.id, 'CLOSED')}
                    className={`px-3 py-1 rounded text-sm transition-colors ${
                      complaint.status === 'CLOSED' 
                        ? 'bg-gray-500 text-white' 
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Closed
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* File Complaint Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold text-orange-900 mb-4">File New Complaint</h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                  placeholder="Brief description of the issue"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                  placeholder="Detailed description of the complaint"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Hostel</label>
                <select
                  value={formData.hostelId}
                  onChange={(e) => setFormData({ ...formData, hostelId: e.target.value, roomId: '' })}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                  required
                >
                  <option value="">Select Hostel</option>
                  {hostels.map(hostel => (
                    <option key={hostel.id} value={hostel.id}>{hostel.name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-orange-900 mb-1">Room (Optional)</label>
                <select
                  value={formData.roomId}
                  onChange={(e) => setFormData({ ...formData, roomId: e.target.value })}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                  disabled={!formData.hostelId}
                >
                  <option value="">Select Room (Optional)</option>
                  {getAvailableRooms(formData.hostelId).map(room => (
                    <option key={room.id} value={room.id}>Room {room.number}</option>
                  ))}
                </select>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-orange-700 hover:bg-orange-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg hover:shadow-lg transition-all duration-200"
                >
                  Submit Complaint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Complaints;