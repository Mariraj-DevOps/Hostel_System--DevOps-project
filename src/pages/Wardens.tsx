import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE } from '../config';
import { Shield, Plus, Edit2, Trash2, Key, Eye, EyeOff, Building2, MapPin, Search, X, Users } from 'lucide-react';

interface Warden {
  id: string;
  name: string;
  phone: string;
  user: { 
    email: string;
    createdAt: string;
  };
  hostel?: { 
    id: string; 
    name: string; 
    location: string; 
  };
}

interface Hostel {
  id: string;
  name: string;
  location: string;
}

const Wardens = () => {
  const { user } = useAuth();
  const [wardens, setWardens] = useState<Warden[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editingWarden, setEditingWarden] = useState<Warden | null>(null);
  const [passwordWarden, setPasswordWarden] = useState<Warden | null>(null);
  const [selectedWarden, setSelectedWarden] = useState<Warden | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    hostelId: '',
    password: ''
  });
  const [passwordData, setPasswordData] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterHostelId, setFilterHostelId] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      const [wardensRes, hostelsRes] = await Promise.all([
        fetch(`${API_BASE}/wardens`, { headers }),
        fetch(`${API_BASE}/hostels`, { headers })
      ]);

      if (!wardensRes.ok) throw new Error('Failed to fetch wardens');
      if (!hostelsRes.ok) throw new Error('Failed to fetch hostels');

      const wardensData = await wardensRes.json();
      const hostelsData = await hostelsRes.json();

      setWardens(wardensData);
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
      const url = editingWarden 
        ? `${API_BASE}/wardens/${editingWarden.id}`
        : `${API_BASE}/wardens`;
      
      const method = editingWarden ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          hostelId: formData.hostelId || null
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to save warden');
      }

      await fetchData();
      setShowModal(false);
      setEditingWarden(null);
      setFormData({ name: '', email: '', phone: '', hostelId: '', password: '' });
    } catch (error) {
      console.error('Error saving warden:', error);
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
      const response = await fetch(`${API_BASE}/wardens/${passwordWarden?.id}/password`, {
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
      setPasswordWarden(null);
      setPasswordData({ newPassword: '', confirmPassword: '' });
      alert('Password updated successfully!');
    } catch (error) {
      console.error('Error updating password:', error);
      setError(error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this warden?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/wardens/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to delete warden');

      await fetchData();
    } catch (error) {
      console.error('Error deleting warden:', error);
      setError('Failed to delete warden');
    }
  };

  const openEditModal = (warden: Warden) => {
    setEditingWarden(warden);
    setFormData({
      name: warden.name,
      email: warden.user.email,
      phone: warden.phone || '',
      hostelId: warden.hostel?.id || '',
      password: ''
    });
    setShowModal(true);
    setError('');
  };

  const openPasswordModal = (warden: Warden) => {
    setPasswordWarden(warden);
    setPasswordData({ newPassword: '', confirmPassword: '' });
    setShowPasswordModal(true);
    setError('');
  };

  const openDetailModal = (warden: Warden) => {
    setSelectedWarden(warden);
    setShowDetailModal(true);
  };

  // Filter wardens based on search term and hostel filter
  const filteredWardens = wardens.filter(warden => {
    const matchesSearch = !searchTerm || 
      warden.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      warden.user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      warden.phone?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesHostel = !filterHostelId || 
      warden.hostel?.id === filterHostelId ||
      (!warden.hostel && filterHostelId === 'unassigned');
    
    return matchesSearch && matchesHostel;
  });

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
          <h1 className="text-2xl font-bold text-orange-900">Wardens Management</h1>
          <p className="text-orange-700 mt-1">Manage wardens and assign them to hostels</p>
        </div>
        
        <button
          onClick={() => {
            setEditingWarden(null);
            setFormData({ name: '', email: '', phone: '', hostelId: '', password: '' });
            setShowModal(true);
            setError('');
          }}
          className="flex items-center space-x-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all duration-200"
        >
          <Plus className="h-4 w-4" />
          <span>Add Warden</span>
        </button>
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
            <label className="block text-sm font-medium text-orange-900 mb-1">Search Wardens</label>
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, email, or phone..."
                className="w-full px-3 py-2 pl-9 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-orange-500" />
            </div>
          </div>

          {/* Hostel Filter */}
          <div>
            <label className="block text-sm font-medium text-orange-900 mb-1">Filter by Assignment</label>
            <div className="flex space-x-2">
              <select
                value={filterHostelId}
                onChange={(e) => setFilterHostelId(e.target.value)}
                className="flex-1 px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
              >
                <option value="">All Wardens</option>
                <option value="unassigned">Unassigned</option>
                {hostels.map(hostel => (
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
              Showing {filteredWardens.length} of {wardens.length} wardens
            </p>
          </div>
        </div>
      </div>

      {/* Wardens Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredWardens.map((warden) => (
          <div key={warden.id} className="bg-white rounded-lg shadow-sm border border-orange-200 p-6 hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <Shield className="h-6 w-6 text-orange-600" />
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => openDetailModal(warden)}
                  className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                  title="View Details"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <button
                  onClick={() => openEditModal(warden)}
                  className="p-2 text-orange-600 hover:bg-orange-100 rounded-lg transition-colors"
                  title="Edit Warden"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => openPasswordModal(warden)}
                  className="p-2 text-green-600 hover:bg-green-100 rounded-lg transition-colors"
                  title="Change Password"
                >
                  <Key className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(warden.id)}
                  className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                  title="Delete Warden"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            
            <h3 className="font-semibold text-orange-900 mb-2 text-lg">{warden.name}</h3>
            <p className="text-sm text-orange-700 mb-1">{warden.user.email}</p>
            {warden.phone && (
              <p className="text-sm text-orange-700 mb-2">{warden.phone}</p>
            )}
            
            <div className="space-y-2 text-sm mt-4">
              {warden.hostel ? (
                <div className="flex items-center space-x-2 text-orange-600">
                  <Building2 className="h-4 w-4" />
                  <span>{warden.hostel.name}</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2 text-gray-500">
                  <Building2 className="h-4 w-4" />
                  <span>Not assigned</span>
                </div>
              )}
              
              {warden.hostel?.location && (
                <div className="flex items-center space-x-2 text-orange-600">
                  <MapPin className="h-4 w-4" />
                  <span>{warden.hostel.location}</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-orange-100">
              <p className="text-xs text-gray-500 uppercase font-medium mb-1">Joined</p>
              <p className="text-sm text-gray-700">
                {new Date(warden.user.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        ))}
      </div>

      {filteredWardens.length === 0 && (
        <div className="text-center py-12">
          <Shield className="h-16 w-16 text-orange-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-orange-900 mb-2">No wardens found</h3>
          <p className="text-orange-700">
            {searchTerm || filterHostelId 
              ? 'Try adjusting your search or filter criteria'
              : 'No wardens available'
            }
          </p>
        </div>
      )}

      {/* Warden Detail Modal */}
      {showDetailModal && selectedWarden && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-orange-200 p-6 rounded-t-lg">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-orange-900">Warden Details</h2>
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
                    <p className="text-lg text-gray-900">{selectedWarden.name}</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-600">Email</label>
                    <p className="text-gray-900">{selectedWarden.user.email}</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-600">Phone</label>
                    <p className="text-gray-900">{selectedWarden.phone || 'Not provided'}</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-600">Role</label>
                    <p className="text-gray-900 flex items-center space-x-2">
                      <Shield className="h-4 w-4 text-orange-600" />
                      <span>Warden</span>
                    </p>
                  </div>
                </div>

                {/* Assignment Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-orange-900 border-b pb-2">Assignment Information</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-600">Assigned Hostel</label>
                    <p className="text-gray-900">
                      {selectedWarden.hostel ? (
                        <span className="flex items-center space-x-2">
                          <Building2 className="h-4 w-4" />
                          <span>{selectedWarden.hostel.name}</span>
                        </span>
                      ) : 'Not assigned'}
                    </p>
                  </div>
                  
                  {selectedWarden.hostel?.location && (
                    <div>
                      <label className="block text-sm font-medium text-gray-600">Hostel Location</label>
                      <p className="text-gray-900">
                        <span className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4" />
                          <span>{selectedWarden.hostel.location}</span>
                        </span>
                      </p>
                    </div>
                  )}
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-600">Joined Date</label>
                    <p className="text-gray-900">
                      {new Date(selectedWarden.user.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 mt-6 pt-6 border-t">
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    openEditModal(selectedWarden);
                  }}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                >
                  Edit Warden
                </button>
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    openPasswordModal(selectedWarden);
                  }}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Change Password
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Warden Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold text-orange-900 mb-4">
              {editingWarden ? 'Edit Warden' : 'Add New Warden'}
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
                  disabled={!!editingWarden}
                />
                {!editingWarden && (
                  <p className="text-xs text-orange-600 mt-1">
                    Default password: Warden@123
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
                <label className="block text-sm font-medium text-orange-900 mb-1">Assign to Hostel</label>
                <select
                  value={formData.hostelId}
                  onChange={(e) => setFormData({ ...formData, hostelId: e.target.value })}
                  className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                >
                  <option value="">No Assignment</option>
                  {hostels.map(hostel => (
                    <option key={hostel.id} value={hostel.id}>
                      {hostel.name} - {hostel.location}
                    </option>
                  ))}
                </select>
              </div>
              
              {!editingWarden && (
                <div>
                  <label className="block text-sm font-medium text-orange-900 mb-1">
                    Custom Password (Optional)
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-orange-50"
                    placeholder="Leave blank for default password"
                    minLength={6}
                  />
                </div>
              )}
              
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
                  {editingWarden ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && passwordWarden && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold text-orange-900 mb-4">
              Change Password for {passwordWarden.name}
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
                  <strong>Note:</strong> The warden will need to use this new password to login.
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

export default Wardens;