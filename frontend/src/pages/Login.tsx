import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Building2, UserCheck, GraduationCap, Eye, EyeOff, Mail, Lock, Shield, User, Building } from 'lucide-react';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'admin' | 'warden' | 'student'>('admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const tabData = {
    admin: {
      icon: Shield,
      title: 'Admin Login',
      placeholderEmail: 'admin@hostel.com',
      color: 'from-amber-600 to-orange-600'
    },
    warden: {
      icon: UserCheck,
      title: 'Warden Login',
      placeholderEmail: 'warden@hostel.com',
      color: 'from-amber-500 to-orange-500'
    },
    student: {
      icon: User,
      title: 'Student Login',
      placeholderEmail: 'student@hostel.com',
      color: 'from-amber-400 to-orange-400'
    }
  };

  const handleTabChange = (tab: 'admin' | 'warden' | 'student') => {
    setActiveTab(tab);
    setEmail('');
    setPassword('');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(email, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed';
      setError(
        message === 'Failed to fetch'
          ? 'Cannot reach the API. Hard-refresh the page (Ctrl+Shift+R) or clear browser cache.'
          : message,
      );
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="min-h-screen flex bg-gray-900">
      {/* Left side - Background with overlay */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-r from-amber-400 to-orange-600 relative">
        <div className="absolute inset-0 bg-black opacity-20"></div>
        <div className="relative z-10 flex flex-col justify-center items-center w-full px-20">
          <div className="flex items-center mb-8">
            <div className="bg-white p-3 rounded-full">
              <Building className="h-10 w-10 text-amber-700" />
            </div>
            <h1 className="ml-4 text-3xl font-bold text-white">Hostel Management</h1>
          </div>
          <p className="text-xl text-gray-200 text-center mt-4">
            Streamlined management solution for modern hostels
          </p>
        </div>
      </div>

      {/* Right side - Login form */}
      <div className="flex flex-col justify-center items-center w-full lg:w-1/2 bg-gray-100 p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex justify-center mb-8">
            <div className="bg-white p-3 rounded-full">
              <Building className="h-10 w-10 text-amber-700" />
            </div>
          </div>
          
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-2">Welcome Back</h2>
          <p className="text-gray-600 text-center mb-8">Sign in to access your account</p>

          <div className="bg-white rounded-xl shadow-lg p-8">
            {/* Tab Navigation */}
            <div className="flex space-x-1 mb-6 bg-gray-100 p-1 rounded-lg">
              {Object.entries(tabData).map(([key, data]) => {
                const Icon = data.icon;
                const isActive = activeTab === key;
                const tabLabels = {
                  admin: 'Admin',
                  warden: 'Warden', 
                  student: 'Student'
                };
                
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleTabChange(key as 'admin' | 'warden' | 'student')}
                    className={`flex items-center justify-center flex-1 py-3 px-4 rounded-md transition-all duration-200 ${
                      isActive
                        ? 'bg-white shadow-sm text-amber-700 font-medium'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {tabLabels[key as keyof typeof tabLabels]}
                  </button>
                );
              })}
            </div>

            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-800 text-center">{error}</p>
              </div>
            )}

            <form className="space-y-6" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-colors bg-white"
                    placeholder={`e.g., ${tabData[activeTab].placeholderEmail}`}
                    required
                    autoComplete="off"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-colors bg-white"
                    placeholder="Enter your password"
                    required
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={togglePasswordVisibility}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    ) : (
                      <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 px-4 rounded-lg font-medium transition-all duration-200 ${
                  loading
                    ? 'bg-amber-400 cursor-not-allowed'
                    : `bg-gradient-to-r ${tabData[activeTab].color} hover:shadow-lg transform hover:scale-105`
                } text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500`}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  `Sign in as ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}`
                )}
              </button>
            </form>

            {/* Demo credentials - text only */}
            <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
              <h3 className="text-sm font-medium text-amber-800 mb-2">Demo Credentials:</h3>
              <div className="text-xs text-amber-700 space-y-1">
                <div><strong>Admin:</strong> admin@hostel.com / Admin@123</div>
                <div><strong>Warden:</strong> warden@hostel.com / Warden@123</div>
                <div><strong>Student:</strong> student@hostel.com / Student@123</div>
              </div>
            </div>

            {/* Security notice */}
            
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
