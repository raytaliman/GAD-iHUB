import { useState, useEffect } from 'react';
import { UserPlus, X, Pencil, Save, Key } from 'lucide-react';
import { toast } from 'react-toastify';
import { supabase } from '../lib/supabase';
import { addLog } from '../lib/systemLogs';

/**
 * Modal component that asks for confirmation before saving changes to a user profile.
 * Displays a list of specific fields that have been changed.
 * 
 * @param {Object} props
 * @param {boolean} props.isOpen - Visibility flag.
 * @param {Object} props.user - The original user data.
 * @param {Object} props.editData - The modified user data.
 * @param {Function} props.onConfirm - Callback to persist changes.
 * @param {Function} props.onCancel - Callback to close the modal.
 */
function ConfirmEditModal({ isOpen, user, editData, onConfirm, onCancel }) {
  if (!isOpen || !user) return null;

  const hasChanges = () => {
    if (!user) return false;
    return (
      editData.username !== user.username ||
      editData.email !== user.email ||
      editData.user_level !== user.user_level ||
      editData.is_active !== user.is_active
    );
  };

  const getChanges = () => {
    const changes = [];
    if (editData.username !== user.username) {
      changes.push(`Username: "${user.username}" → "${editData.username}"`);
    }
    if (editData.email !== user.email) {
      changes.push(`Email: "${user.email}" → "${editData.email}"`);
    }
    if (editData.user_level !== user.user_level) {
      changes.push(`User Level: "${user.user_level}" → "${editData.user_level}"`);
    }
    if (editData.is_active !== user.is_active) {
      changes.push(`Status: "${user.is_active ? 'Active' : 'Inactive'}" → "${editData.is_active ? 'Active' : 'Inactive'}"`);
    }
    return changes;
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label="Confirm edit"
    >
      <div
        className="bg-white rounded-3xl shadow-xl max-w-md w-full p-6 border border-slate-100 animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 mb-4">
          <h3 className="font-black text-slate-800 text-lg tracking-tight">Confirm Changes</h3>
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-xl transition-all"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mb-6">
          <p className="text-slate-600 text-xs font-semibold leading-relaxed mb-4">
            Are you sure you want to save the following changes for user{' '}
            <span className="font-black text-[#7030a0]">{user.username}</span>?
          </p>
          {hasChanges() && (
            <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100">
              <ul className="text-xs font-bold text-slate-600 space-y-2">
                {getChanges().map((change, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-[#7030a0] mt-0.5">•</span>
                    <span>{change}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-bold transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-white text-xs font-bold bg-[#7030a0] hover:bg-[#5b2783] active:scale-95 transition-all flex items-center gap-2"
          >
            <Save size={14} />
            Confirm Save
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Modal component for editing user information.
 */
function EditUserModal({ isOpen, user, onClose, onEdit, saving }) {
  const [showConfirmEdit, setShowConfirmEdit] = useState(false);
  const [editData, setEditData] = useState({
    username: '',
    email: '',
    user_level: 'assistant',
    is_active: true,
  });

  useEffect(() => {
    if (user) {
      setEditData({
        username: user.username || '',
        email: user.email || '',
        user_level: user.user_level || 'assistant',
        is_active: user.is_active !== undefined ? user.is_active : true,
      });
      setShowConfirmEdit(false);
    }
  }, [user]);

  if (!isOpen || !user) return null;

  const handleSave = (e) => {
    e?.preventDefault();
    if (!editData.username || !editData.email) return;
    setShowConfirmEdit(true);
  };

  const handleConfirmSave = () => {
    setShowConfirmEdit(false);
    if (onEdit) {
      onEdit(user.id, editData);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit user info"
    >
      <div
        className="bg-white rounded-3xl shadow-xl max-w-md w-full p-6 border border-slate-100 animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-50 text-[#7030a0]">
              <Pencil size={18} />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-lg tracking-tight">Edit User Info</h3>
              <p className="text-[11px] font-semibold text-slate-400">Update account credentials and permissions</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-xl transition-all"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
              Username
            </label>
            <input
              type="text"
              value={editData.username}
              onChange={(e) => setEditData({ ...editData, username: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0] transition-all"
              placeholder="Username"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={editData.email}
              onChange={(e) => setEditData({ ...editData, email: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0] transition-all"
              placeholder="Email address"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                User Level
              </label>
              <select
                value={editData.user_level}
                onChange={(e) => setEditData({ ...editData, user_level: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0] transition-all"
              >
                <option value="assistant">Assistant</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                Status
              </label>
              <select
                value={editData.is_active ? 'active' : 'inactive'}
                onChange={(e) => setEditData({ ...editData, is_active: e.target.value === 'active' })}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0] transition-all"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="mt-6 pt-4 flex justify-end gap-2.5 border-t border-slate-50">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 transition-all text-xs font-bold disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !editData.username || !editData.email}
              className="px-4 py-2 rounded-xl text-white text-xs font-bold bg-[#7030a0] hover:bg-[#5b2783] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 active:scale-95 shadow-md shadow-purple-900/10"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
      <ConfirmEditModal
        isOpen={showConfirmEdit}
        user={user}
        editData={editData}
        onConfirm={handleConfirmSave}
        onCancel={() => setShowConfirmEdit(false)}
      />
    </div>
  );
}

/**
 * Modal component for creating a new user.
 */
function AddUserModal({ isOpen, onClose, onSubmit, saving }) {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    user_level: 'assistant',
    is_active: true,
  });
  const [passwordErrors, setPasswordErrors] = useState([]);

  const validatePassword = (password) => {
    const errors = [];
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    return errors;
  };

  const handlePasswordChange = (password) => {
    setFormData({ ...formData, password });
    if (password) {
      const errors = validatePassword(password);
      setPasswordErrors(errors);
    } else {
      setPasswordErrors([]);
    }
  };

  const handleConfirmPasswordChange = (confirmPassword) => {
    setFormData({ ...formData, confirmPassword });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = validatePassword(formData.password);

    if (formData.password !== formData.confirmPassword) {
      errors.push('Passwords do not match');
      setPasswordErrors(errors);
      return;
    }

    if (errors.length > 0) {
      setPasswordErrors(errors);
      return;
    }

    if (formData.username && formData.email && formData.password) {
      onSubmit(formData);
      setFormData({ username: '', email: '', password: '', confirmPassword: '', user_level: 'assistant', is_active: true });
      setPasswordErrors([]);
    }
  };

  const handleClose = () => {
    setFormData({ username: '', email: '', password: '', confirmPassword: '', user_level: 'assistant', is_active: true });
    setPasswordErrors([]);
    onClose();
  };

  const isPasswordValid = formData.password &&
    formData.confirmPassword &&
    passwordErrors.length === 0 &&
    formData.password === formData.confirmPassword &&
    formData.password.length >= 8 &&
    /[a-z]/.test(formData.password) &&
    /[A-Z]/.test(formData.password) &&
    /[0-9]/.test(formData.password);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add user"
    >
      <div
        className="bg-white rounded-3xl shadow-xl max-w-md w-full p-6 border border-slate-100 animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 mb-6">
          <h3 className="font-black text-slate-800 text-lg tracking-tight">Add User</h3>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-xl transition-all"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">User Name</label>
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0] transition-all placeholder:text-slate-300"
              placeholder="Enter username"
              required
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Email Address</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0] transition-all placeholder:text-slate-300"
              placeholder="Enter email"
              required
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Password</label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              className={`w-full border rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0] transition-all placeholder:text-slate-300 ${formData.password && passwordErrors.length > 0
                ? 'border-rose-200 focus:ring-rose-50 focus:border-rose-500'
                : 'border-slate-200'
                }`}
              placeholder="Min 8 chars, mixed case, number"
              required
            />
            {formData.password && passwordErrors.length > 0 && (
              <ul className="mt-2 text-[10px] font-bold text-rose-600 space-y-0.5">
                {passwordErrors.map((error, idx) => (
                  <li key={idx}>• {error}</li>
                ))}
              </ul>
            )}
            {formData.password && passwordErrors.length === 0 && formData.password.length >= 8 && (
              <p className="mt-2 text-[10px] font-bold text-emerald-600">✓ Password meets all requirements</p>
            )}
            {!formData.password && (
              <p className="mt-1.5 text-[10px] font-semibold text-slate-400">
                Password must be at least 8 characters with uppercase, lowercase, and a number
              </p>
            )}
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Confirm Password</label>
            <input
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => handleConfirmPasswordChange(e.target.value)}
              className={`w-full border rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0] transition-all placeholder:text-slate-300 ${formData.confirmPassword && formData.password !== formData.confirmPassword
                ? 'border-rose-200 focus:ring-rose-50 focus:border-rose-500'
                : 'border-slate-200'
                }`}
              placeholder="Confirm password"
              required
            />
            {formData.confirmPassword && formData.password !== formData.confirmPassword && (
              <p className="mt-2 text-[10px] font-bold text-rose-600">• Passwords do not match</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">User Level</label>
              <select
                value={formData.user_level}
                onChange={(e) => setFormData({ ...formData, user_level: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0] transition-all"
              >
                <option value="assistant">Assistant</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Status</label>
              <select
                value={formData.is_active ? 'active' : 'inactive'}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0] transition-all"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-50">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-bold transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !formData.username || !formData.email || !isPasswordValid}
              className="px-4 py-2 rounded-xl text-white text-xs font-bold bg-[#7030a0] hover:bg-[#5b2783] transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
            >
              {saving ? 'Adding...' : 'Add User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Modal component for confirming the toggling of a user's active status.
 */
function ConfirmStatusModal({ isOpen, user, newStatus, onConfirm, onCancel }) {
  if (!isOpen || !user) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label="Confirm status change"
    >
      <div
        className="bg-white rounded-3xl shadow-xl max-w-md w-full p-6 border border-slate-100 animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 mb-4">
          <h3 className="font-black text-slate-800 text-lg tracking-tight">
            {newStatus ? 'Activate User' : 'Deactivate User'}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-xl transition-all"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <p className="text-slate-600 text-xs font-semibold leading-relaxed mb-6">
          Are you sure you want to {newStatus ? 'activate' : 'deactivate'} the user{' '}
          <span className="font-black text-[#7030a0]">{user.username}</span>?
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-bold transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-white text-xs font-bold transition-all active:scale-95 ${newStatus
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : 'bg-rose-600 hover:bg-rose-755'
              }`}
          >
            {newStatus ? 'Activate' : 'Deactivate'}
          </button>
        </div>
      </div>
    </div>
  );
}


/**
 * Modal dialog for confirming password reset for a user.
 */
function ResetPasswordModal({ isOpen, user, onClose, onConfirm, saving }) {
  if (!isOpen || !user) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Reset password confirmation"
    >
      <div
        className="bg-white rounded-3xl shadow-xl max-w-md w-full p-6 border border-slate-100 animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 flex-shrink-0">
              <Key size={20} />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-lg tracking-tight">Reset Password</h3>
              <p className="text-[11px] font-semibold text-slate-400">Restore user password to system default</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-xl transition-all"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mb-3 space-y-3.5">
          <p className="text-slate-600 text-xs font-medium leading-relaxed">
            Are you sure you want to reset the password to the default <span className='
            font-black text-slate-800'>(D0stregi0n1)</span> for{' '}
            <span className="font-black text-slate-800">{user.username}</span> ({user.email})?
          </p>
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-50">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 transition-all text-xs font-bold disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={saving}
            className="px-4 py-2 rounded-xl text-white text-xs font-bold bg-amber-600 hover:bg-amber-700 transition-all flex items-center gap-2 active:scale-95 shadow-md shadow-amber-600/20 disabled:opacity-50"
          >
            <Key size={14} />
            {saving ? 'Resetting...' : 'Reset Password'}
          </button>
        </div>
      </div>
    </div>
  );
}


/**
 * Page component that manages the dashboard's administrative users.
 * Allows admins to view, create, edit, and toggle the status of other users.
 * Automatically polls for updates every 10 seconds.
 */
export default function Users() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [users, setUsers] = useState([]);
  const [statusChangeModal, setStatusChangeModal] = useState(null);
  const [editUserModal, setEditUserModal] = useState(null);
  const [resetPasswordUser, setResetPasswordUser] = useState(null);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [addUserModalOpen, setAddUserModalOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [saving, setSaving] = useState(false);

  /**
   * Loads the current list of users from the 'users' table.
   */
  useEffect(() => {
    loadUsers(false);
  }, []);

  /**
   * Real-time polling to ensure user list is up-to-date.
   */
  useEffect(() => {
    const id = setInterval(() => loadUsers(true), 10000);
    return () => clearInterval(id);
  }, []);

  /**
   * Fetches data from Supabase.
   * @param {boolean} [silent=false] - If true, hides the loading spinner.
   */
  const loadUsers = async (silent = false) => {
    if (!supabase) {
      setError('Supabase is not configured');
      setLoading(false);
      return;
    }

    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      // Fetch users from auth.users table (requires admin access)
      // For now, we'll use a placeholder approach
      // In production, you'd need to create a users table or use Supabase Admin API
      const { data, error: err } = await supabase
        .from('users')
        .select('id, username, email, created_at, is_active, user_level')
        .order('created_at', { ascending: false });

      if (err) {
        if (!silent) {
          console.warn('Users table not found, using placeholder data:', err);
          setUsers([
            {
              id: '1',
              username: 'admin',
              email: 'admin@example.com',
              created_at: new Date().toISOString(),
              is_active: true,
              user_level: 'admin',
            },
          ]);
        }
      } else {
        setUsers(data || []);
      }
    } catch (e) {
      if (!silent) {
        setError(e?.message || 'Failed to load users');
        setUsers([
          {
            id: '1',
            username: 'admin',
            created_at: new Date().toISOString(),
            is_active: true,
            user_level: 'admin',
          },
        ]);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  /**
   * Helper to format timestamps for display.
   * @private
   */
  const formatDate = (dateString) => {
    if (!dateString) return '–';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleStatusChange = (user) => {
    const newStatus = !user.is_active;
    setStatusChangeModal({ user, newStatus });
  };

  /**
   * Saves the updated active status for a specific user.
   */
  const confirmStatusChange = async () => {
    if (!statusChangeModal || !supabase) return;

    const { user, newStatus } = statusChangeModal;
    setUpdating(true);

    try {
      const { error: err } = await supabase
        .from('users')
        .update({ is_active: newStatus })
        .eq('id', user.id);

      if (err) {
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, is_active: newStatus } : u))
        );
      } else {
        addLog({
          action: 'edit',
          target: 'User',
          details: `User ${user.username} ${newStatus ? 'activated' : 'deactivated'}`,
        });
        await loadUsers();
      }
    } catch (e) {
      // On error, still update local state for placeholder data
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_active: newStatus } : u))
      );
    } finally {
      setUpdating(false);
      setStatusChangeModal(null);
    }
  };

  /**
   * Persists changes made to a user's profile.
   */
  const handleEditUser = async (userId, editData) => {
    if (!supabase) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
              ...u,
              username: editData.username,
              email: editData.email,
              user_level: editData.user_level,
              is_active: editData.is_active,
            }
            : u
        )
      );
      addLog({ action: 'edit', target: 'User', details: `User ${editData.username} (${userId})` });
      setEditUserModal(null);
      return;
    }

    setUpdating(true);
    try {
      const { error: err } = await supabase
        .from('users')
        .update({
          username: editData.username,
          email: editData.email,
          user_level: editData.user_level,
          is_active: editData.is_active,
        })
        .eq('id', userId);

      if (err) {
        console.error('Error updating user:', err);
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId
              ? {
                ...u,
                username: editData.username,
                email: editData.email,
                user_level: editData.user_level,
                is_active: editData.is_active,
              }
              : u
          )
        );
      } else {
        addLog({ action: 'edit', target: 'User', details: `User ${editData.username} (${userId})` });
        await loadUsers();
      }
      setEditUserModal(null);
    } catch (e) {
      console.error('Error editing user:', e);
      // On error, still update local state for placeholder data
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
              ...u,
              username: editData.username,
              email: editData.email,
              user_level: editData.user_level,
              is_active: editData.is_active,
            }
            : u
        )
      );
      setEditUserModal(null);
    } finally {
      setUpdating(false);
    }
  };

  /**
   * Resets a user's password to the default password 'D0stregi0n1'.
   */
  const handleConfirmResetPassword = async () => {
    if (!resetPasswordUser) return;
    const targetUser = resetPasswordUser;
    setResettingPassword(true);

    try {
      if (supabase) {
        const { error: err } = await supabase
          .from('users')
          .update({ password_hash: 'D0stregi0n1' })
          .eq('id', targetUser.id);

        if (err) {
          console.error('Error resetting password in Supabase:', err);
          throw err;
        }
      }

      addLog({
        action: 'edit',
        target: 'User',
        details: `Password reset to default (D0stregi0n1) for user ${targetUser.username} (${targetUser.id})`,
      });

      toast.success(`Password for "${targetUser.username}" reset to default (D0stregi0n1)`, {
        position: 'top-center',
      });
      setResetPasswordUser(null);
      await loadUsers(true);
    } catch (e) {
      console.error('Password reset failed:', e);
      toast.error(e?.message || 'Failed to reset password', { position: 'top-center' });
    } finally {
      setResettingPassword(false);
    }
  };

  /**
   * Creates a new user in the system.
   */
  const handleAddUser = async (userData) => {
    if (!supabase) {
      const newUser = {
        id: String(Date.now()),
        username: userData.username,
        email: userData.email,
        created_at: new Date().toISOString(),
        is_active: userData.is_active,
        user_level: userData.user_level || 'assistant',
      };
      setUsers((prev) => [newUser, ...prev]);
      addLog({ action: 'add', target: 'User', details: `User ${userData.username} added` });
      setAddUserModalOpen(false);
      return;
    }

    setSaving(true);
    try {
      // Note: In production, passwords should be hashed server-side using bcrypt
      // For now, we're storing a placeholder hash. Implement proper password hashing:
      // - Use Supabase Auth: supabase.auth.admin.createUser()
      // - Or hash on backend before inserting
      // - Or use a library like bcryptjs in a serverless function
      const passwordHash = `$2a$10$placeholder_${userData.password.substring(0, 10)}_hash_needed`;

      // Try to insert into users table
      const { error: insertError } = await supabase.from('users').insert({
        username: userData.username,
        email: userData.email,
        password_hash: passwordHash, // In production, use properly hashed password
        is_active: userData.is_active,
        user_level: userData.user_level || 'assistant',
      });

      if (insertError) {
        console.error('Error inserting user:', insertError);
        const newUser = {
          id: String(Date.now()),
          username: userData.username,
          email: userData.email,
          created_at: new Date().toISOString(),
          is_active: userData.is_active,
          user_level: userData.user_level || 'assistant',
        };
        setUsers((prev) => [newUser, ...prev]);
      } else {
        addLog({ action: 'add', target: 'User', details: `User ${userData.username} added` });
        await loadUsers();
      }
    } catch (e) {
      console.error('Error adding user:', e);
      // On error, add to local state for placeholder
      const newUser = {
        id: String(Date.now()),
        username: userData.username,
        email: userData.email,
        created_at: new Date().toISOString(),
        is_active: userData.is_active,
        user_level: userData.user_level || 'assistant',
      };
      setUsers((prev) => [newUser, ...prev]);
    } finally {
      setSaving(false);
      setAddUserModalOpen(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-black text-slate-800 text-lg tracking-tight">Users</h2>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mt-0.5">Manage user accounts and permission roles</p>
          </div>
          <button
            type="button"
            onClick={() => setAddUserModalOpen(true)}
            className="flex items-center gap-2 px-4.5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-[#7030a0] hover:from-violet-700 hover:to-[#5b2783] hover:shadow-lg hover:shadow-violet-200/50 transition-all duration-200 active:scale-95 shrink-0"
          >
            <UserPlus size={16} />
            Add User
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-amber-50/55 border border-amber-100 text-amber-800 text-xs font-semibold leading-relaxed">
            {error}. Note: You may need to create a users table in Supabase or use the Admin API to fetch users.
          </div>
        )}

        {loading ? (
          <div className="h-48 flex items-center justify-center text-slate-400 font-semibold text-sm">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-slate-400 text-xs font-semibold">
            No users found. Click &quot;Add User&quot; to create a new account.
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-100 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left bg-slate-50/50 text-slate-400 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider">
                  <th className="py-3.5 px-4 font-semibold">User Name</th>
                  <th className="py-3.5 px-4 font-semibold">Email</th>
                  <th className="py-3.5 px-4 font-semibold">Date Created</th>
                  <th className="py-3.5 px-4 font-semibold">User Level</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {users.map((user, index) => (
                  <tr
                    key={user.id}
                    className="hover:bg-slate-50/50 transition-colors animate-fade-in-up"
                    style={{
                      animationDelay: `${index * 50}ms`,
                      animationFillMode: 'both',
                    }}
                  >
                    <td className="py-3 px-4 font-bold text-slate-800 text-xs">{user.username || '–'}</td>
                    <td className="py-3 px-4 text-slate-600 font-semibold text-xs">{user.email || '–'}</td>
                    <td className="py-3 px-4 text-slate-500 font-medium text-xs whitespace-nowrap">{formatDate(user.created_at)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${user.user_level === 'admin'
                          ? 'bg-violet-50 text-[#7030a0] border border-violet-100/50'
                          : 'bg-blue-50 text-blue-700 border border-blue-100/50'
                          }`}
                      >
                        {user.user_level || 'assistant'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${user.is_active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100/50'
                          : 'bg-rose-50 text-rose-700 border border-rose-100/50'
                          }`}
                      >
                        {user.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditUserModal(user)}
                          title="Edit user info"
                          aria-label={`Edit ${user.username || 'user'}`}
                          className="p-2 rounded-xl text-slate-400 hover:text-[#7030a0] hover:bg-violet-50 border border-transparent hover:border-violet-100 active:scale-95 transition-all duration-200 inline-flex items-center justify-center group"
                        >
                          <Pencil size={15} className="group-hover:scale-110 transition-transform" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setResetPasswordUser(user)}
                          title="Reset password to default (D0stregi0n1)"
                          aria-label={`Reset password for ${user.username || 'user'}`}
                          className="p-2 rounded-xl text-slate-400 hover:text-amber-600 hover:bg-amber-50 border border-transparent hover:border-amber-100 active:scale-95 transition-all duration-200 inline-flex items-center justify-center group"
                        >
                          <Key size={15} className="group-hover:scale-110 transition-transform" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>


      <AddUserModal
        isOpen={addUserModalOpen}
        onClose={() => setAddUserModalOpen(false)}
        onSubmit={handleAddUser}
        saving={saving}
      />
      <EditUserModal
        isOpen={!!editUserModal}
        user={editUserModal}
        onClose={() => setEditUserModal(null)}
        onEdit={handleEditUser}
        saving={updating}
      />
      <ResetPasswordModal
        isOpen={!!resetPasswordUser}
        user={resetPasswordUser}
        onClose={() => setResetPasswordUser(null)}
        onConfirm={handleConfirmResetPassword}
        saving={resettingPassword}
      />
      <ConfirmStatusModal
        isOpen={!!statusChangeModal}
        user={statusChangeModal?.user}
        newStatus={statusChangeModal?.newStatus}
        onConfirm={confirmStatusChange}
        onCancel={() => setStatusChangeModal(null)}
      />
    </div>
  );
}
