import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE } from '../config';
import { Building2, Plus, Edit2, Trash2, Users, MapPin } from 'lucide-react';

interface Student {
  id: string;
  name: string;
}

interface Room {
  id: string;
  number: string;
  capacity: number;
  students: Student[];
}

interface Hostel {
  id: string;
  name: string;
  location: string;
  rooms: Room[];
  students: Student[];
}

const Hostels = () => {
  const { user } = useAuth();
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showHostelModal, setShowHostelModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [editingHostel, setEditingHostel] = useState<Hostel | null>(null);
  const [editingRoom, setEditingRoom] = useState<{ room: Room; hostelId: string } | null>(null);
  const [selectedHostel, setSelectedHostel] = useState<string>('');
  const [formData, setFormData] = useState({ name: '', location: '' });
  const [roomFormData, setRoomFormData] = useState({ number: '', capacity: '' });

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;
    fetchHostels();
  }, [user]);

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
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitHostel = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('token');
      const url = editingHostel 
        ? `${API_BASE}/hostels/${editingHostel.id}`
        : `${API_BASE}/hostels`;
      
      const method = editingHostel ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        await fetchHostels();
        setShowHostelModal(false);
        setEditingHostel(null);
        setFormData({ name: '', location: '' });
      }
    } catch (error) {
      console.error('Error saving hostel:', error);
    }
  };

  const handleSubmitRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('token');
      
      if (editingRoom) {
        // Update existing room
        const response = await fetch(`${API_BASE}/hostels/${editingRoom.hostelId}/rooms/${editingRoom.room.id}`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            number: roomFormData.number,
            capacity: parseInt(roomFormData.capacity)
          }),
        });

        if (response.ok) {
          await fetchHostels();
          setShowRoomModal(false);
          setEditingRoom(null);
          setRoomFormData({ number: '', capacity: '' });
        }
      } else {
        // Create new room
        const response = await fetch(`${API_BASE}/hostels/${selectedHostel}/rooms`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            number: roomFormData.number,
            capacity: parseInt(roomFormData.capacity)
          }),
        });

        if (response.ok) {
          await fetchHostels();
          setShowRoomModal(false);
          setRoomFormData({ number: '', capacity: '' });
        }
      }
    } catch (error) {
      console.error('Error saving room:', error);
    }
  };

  const handleDeleteHostel = async (id: string) => {
    if (!confirm('Are you sure you want to delete this hostel? This will also delete all rooms.')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/hostels/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        await fetchHostels();
      }
    } catch (error) {
      console.error('Error deleting hostel:', error);
    }
  };

  const handleDeleteRoom = async (hostelId: string, roomId: string) => {
    if (!confirm('Are you sure you want to delete this room? This action cannot be undone.')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/hostels/${hostelId}/rooms/${roomId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        await fetchHostels();
      }
    } catch (error) {
      console.error('Error deleting room:', error);
    }
  };

  const openEditModal = (hostel: Hostel) => {
    setEditingHostel(hostel);
    setFormData({ name: hostel.name, location: hostel.location });
    setShowHostelModal(true);
  };

  const openEditRoomModal = (hostelId: string, room: Room) => {
    setEditingRoom({ room, hostelId });
    setRoomFormData({ number: room.number, capacity: room.capacity.toString() });
    setShowRoomModal(true);
  };

  const openAddRoomModal = () => {
    setEditingRoom(null);
    setRoomFormData({ number: '', capacity: '' });
    setShowRoomModal(true);
  };

  const openAddHostelModal = () => {
    setEditingHostel(null);
    setFormData({ name: '', location: '' });
    setShowHostelModal(true);
  };

  if (user?.role !== 'ADMIN') {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">Access denied. Admin role required.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Hostels Management</h1>
          <p className="text-gray-600">Manage hostels and their rooms</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={openAddHostelModal}
            className="flex items-center space-x-2 bg-gray-100 bg-opacity-80 backdrop-blur-sm hover:bg-opacity-100 transition-all duration-300 border border-white border-opacity-60 px-4 py-2 rounded-xl"
          >
            <Plus className="h-4 w-4" />
            <span>Add Hostel</span>
          </button>
          <button
            onClick={openAddRoomModal}
            className="flex items-center space-x-2 bg-gray-100 bg-opacity-80 backdrop-blur-sm hover:bg-opacity-100 transition-all duration-300 border border-white border-opacity-60 px-4 py-2 rounded-xl"
          >
            <Plus className="h-4 w-4" />
            <span>Add Room</span>
          </button>
          
        </div>
      </div>

      {/* Hostels Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-2 gap-6">
        {hostels.map((hostel) => (
          <div key={hostel.id} className="bg-white bg-opacity-80 backdrop-blur-sm rounded-2xl p-6 shadow-md hover:shadow-lg transition-all duration-300 border border-white border-opacity-60">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-orange-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800">{hostel.name}</h3>
                  <div className="flex items-center space-x-1 text-sm text-gray-600">
                    <MapPin className="h-3 w-3" />
                    <span>{hostel.location}</span>
                  </div>
                </div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => openEditModal(hostel)}
                  className="p-2 text-blue-600 hover:bg-blue-100 rounded-xl transition-colors"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDeleteHostel(hostel.id)}
                  className="p-2 text-red-600 hover:bg-red-100 rounded-xl transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-3 border border-blue-100 text-center">
                <div className="text-lg font-bold text-gray-800">{hostel.rooms.length}</div>
                <div className="text-xs text-gray-600">Total Rooms</div>
              </div>
              <div className="bg-gradient-to-r from-amber-50 to-yellow-50 rounded-xl p-3 border border-amber-100 text-center">
                <div className="text-lg font-bold text-gray-800">{hostel.students.length}</div>
                <div className="text-xs text-gray-600">Students</div>
              </div>
            </div>

            {/* Rooms */}
            <div>
              <h4 className="font-medium text-gray-800 mb-2">Rooms</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {hostel.rooms.map((room) => {
                  const isRoomFull = room.students.length >= room.capacity;
                  
                  return (
                    <div key={room.id} className="flex items-center justify-between py-2 px-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-100">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium text-sm">Room {room.number}</span>
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            isRoomFull ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                          }`}>
                            {isRoomFull ? 'FULL' : 'AVAILABLE'}
                          </span>
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          {room.students.length}/{room.capacity} occupied
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="flex items-center space-x-1 text-sm">
                          <Users className="h-3 w-3 text-gray-600" />
                          <span className={`${
                            isRoomFull ? 'text-red-600' : 'text-gray-600'
                          }`}>
                            {room.students.length}/{room.capacity}
                          </span>
                        </div>
                        <div className="flex space-x-1">
                          <button
                            onClick={() => openEditRoomModal(hostel.id, room)}
                            className="p-1 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                            title="Edit Room"
                          >
                            <Edit2 className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteRoom(hostel.id, room.id)}
                            className="p-1 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                            title="Delete Room"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {hostel.rooms.length === 0 && (
                  <p className="text-gray-500 text-sm text-center py-4">No rooms in this hostel</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {hostels.length === 0 && (
        <div className="text-center py-12 bg-white bg-opacity-80 backdrop-blur-sm rounded-2xl shadow-md border border-white border-opacity-60">
          <p className="text-gray-500">No hostels found. Add one to get started.</p>
        </div>
      )}

      {/* Add/Edit Hostel Modal */}
      {showHostelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              {editingHostel ? 'Edit Hostel' : 'Add New Hostel'}
            </h2>
            
            <form onSubmit={handleSubmitHostel} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-800 mb-1">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-gray-50"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-800 mb-1">Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-gray-50"
                  required
                />
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowHostelModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors duration-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 rounded-xl transition-all duration-300 shadow-md"
                >
                  {editingHostel ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Room Modal */}
      {showRoomModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              {editingRoom ? 'Edit Room' : 'Add New Room'}
            </h2>
            
            <form onSubmit={handleSubmitRoom} className="space-y-4">
              {!editingRoom && (
                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-1">Select Hostel</label>
                  <select
                    value={selectedHostel}
                    onChange={(e) => setSelectedHostel(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-gray-50"
                    required
                  >
                    <option value="">Choose Hostel</option>
                    {hostels.map(hostel => (
                      <option key={hostel.id} value={hostel.id}>{hostel.name}</option>
                    ))}
                  </select>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-800 mb-1">Room Number</label>
                <input
                  type="text"
                  value={roomFormData.number}
                  onChange={(e) => setRoomFormData({ ...roomFormData, number: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-gray-50"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-800 mb-1">Capacity</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={roomFormData.capacity}
                  onChange={(e) => setRoomFormData({ ...roomFormData, capacity: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-gray-50"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Maximum capacity: 10 students</p>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowRoomModal(false);
                    setEditingRoom(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors duration-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 rounded-xl transition-all duration-300 shadow-md"
                >
                  {editingRoom ? 'Update Room' : 'Create Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Hostels;