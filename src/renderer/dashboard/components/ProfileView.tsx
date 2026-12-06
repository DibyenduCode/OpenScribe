import React, { useState, useRef } from 'react';
import {
  User,
  Mail,
  Phone,
  Camera,
  LogOut,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Cloud,
  Calendar,
  Sparkles,
  RefreshCw,
  ExternalLink,
  Lock,
  Coins,
  Zap,
} from 'lucide-react';
import type { UserProfile } from '../../../types';

interface ProfileViewProps {
  user: UserProfile;
  authToken?: string;
  onUpdateUser: (updatedUser: UserProfile) => void;
  onUpdateAuth?: (newToken: string) => void;
  onLogout: () => void;
}

const API_BASE = 'http://localhost/openscribe/api';

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  authToken,
  onUpdateUser,
  onUpdateAuth,
  onLogout,
}) => {
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(user.avatar_url);

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Password Change States
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => {
      setStatusMsg(null);
    }, 4500);
  };

  // 1. Handle Avatar File Upload to Server
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showStatus('error', 'Image size must be less than 5MB.');
      return;
    }

    setUploadingAvatar(true);
    setStatusMsg(null);

    const formData = new FormData();
    formData.append('avatar', file);
    if (authToken) {
      formData.append('token', authToken);
    }

    try {
      const res = await fetch(`${API_BASE}/user/upload_avatar.php`, {
        method: 'POST',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to upload avatar.');
      }

      const newAvatar = data.avatar_url;
      setAvatarUrl(newAvatar);
      const updated = { ...user, avatar_url: newAvatar };
      onUpdateUser(updated);
      showStatus('success', 'Profile photo updated and stored on server!');
    } catch (err: any) {
      console.error('Avatar upload error:', err);
      showStatus('error', err.message || 'Avatar upload failed.');
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // 2. Handle Profile Info Update
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showStatus('error', 'Full name is required.');
      return;
    }

    setSavingProfile(true);
    setStatusMsg(null);

    try {
      const res = await fetch(`${API_BASE}/user/profile.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update profile.');
      }

      onUpdateUser(data.user);
      showStatus('success', 'Profile changes saved successfully!');
    } catch (err: any) {
      console.error('Save profile error:', err);
      showStatus('error', err.message || 'Could not save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  // 3. Handle Password Change
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showStatus('error', 'Please enter your current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      showStatus('error', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showStatus('error', 'New password and confirmation do not match.');
      return;
    }

    setChangingPassword(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`${API_BASE}/user/change_password.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update password.');
      }

      if (data.new_auth_token && onUpdateAuth) {
        onUpdateAuth(data.new_auth_token);
      }

      showStatus('success', 'Account password updated successfully on server!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      console.error('Change password error:', err);
      showStatus('error', err.message || 'Could not update password.');
    } finally {
      setChangingPassword(false);
    }
  };

  // 4. Handle Logout & Account Switching
  const handleSignOut = async () => {
    if (!confirm('Are you sure you want to sign out? You will be prompted to log in again.')) {
      return;
    }

    setLoggingOut(true);
    try {
      if (authToken) {
        await fetch(`${API_BASE}/auth/logout.php`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      }
    } catch (err) {
      console.warn('Logout API notification failed, clearing local session:', err);
    } finally {
      setLoggingOut(false);
      onLogout();
    }
  };

  return (
    <div className="max-w-3xl space-y-7 animate-fade-in pb-12">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Account & Profile</h2>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold uppercase">
            Active Session
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Manage your account profile, sync status, and server credentials.
        </p>
      </div>

      {/* Status Banners */}
      {statusMsg && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 transition-all ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Avatar Card */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="relative group">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={name}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-200 shadow-md group-hover:opacity-90 transition-opacity"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-teal-500 to-indigo-600 flex items-center justify-center text-white font-extrabold text-2xl shadow-md border-2 border-slate-200">
                {name ? name.charAt(0).toUpperCase() : 'U'}
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              className="absolute -bottom-1 -right-1 w-7 h-7 bg-white rounded-full border border-slate-200 shadow-md flex items-center justify-center text-slate-700 hover:text-teal-600 hover:scale-110 transition-all cursor-pointer"
              title="Upload photo to server"
            >
              {uploadingAvatar ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-600" />
              ) : (
                <Camera className="w-3.5 h-3.5" />
              )}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={handleAvatarFileChange}
            />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">{name}</h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 font-bold">
                {user.plan_type === 'cloud_paid' ? 'Cloud Paid' : 'BYOK Free'}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">{user.email}</p>
            <p className="text-[11px] text-slate-400 mt-1">
              Avatar images are stored securely on the OpenScribe server.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingAvatar}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
          >
            {uploadingAvatar ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <Camera className="w-3.5 h-3.5 text-slate-500" />
                <span>Change Photo</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Edit Profile Form */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-5">
        <h3 className="text-sm font-bold text-slate-900">Personal Information</h3>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 font-medium focus:bg-white focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none transition-all"
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 font-medium focus:bg-white focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none transition-all font-mono"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Email (Read-only) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Email Address
                </label>
                <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified
                </span>
              </div>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-500 cursor-not-allowed font-mono select-text"
                />
              </div>
            </div>

            {/* Member Since */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Account Created
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  disabled
                  value={user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Active'}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-500 cursor-not-allowed font-mono"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {savingProfile ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Security & Change Password Card */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Lock className="w-4 h-4 text-teal-600" />
            <span>Security & Change Password</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Update your account password for both desktop app and web portal.
          </p>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:border-teal-500 outline-none transition-all shadow-2xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 chars"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:border-teal-500 outline-none transition-all shadow-2xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:border-teal-500 outline-none transition-all shadow-2xs"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={changingPassword}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {changingPassword ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Cloud AI Credits & Usage Display Card (Purchased strictly from Website) */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-4">
        {Number(user.cloud_credits || 0) <= 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0"></span>
              <span><strong>Cloud Credits Exhausted:</strong> Your balance is $0.00. Purchase a credit pack to continue using Zero-Config Cloud AI.</span>
            </div>
            <button
              type="button"
              onClick={() => window.electronAPI.openExternal('http://localhost/openscribe/credits.php')}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 cursor-pointer transition-all self-start sm:self-auto shadow-2xs"
            >
              Buy Credits &rarr;
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">OpenScribe Cloud AI</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 font-bold uppercase">
                  Zero-Config
                </span>
                {Number(user.cloud_credits || 0) <= 0 && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold uppercase">
                    Exhausted
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Dictate with zero API keys. To buy credits, purchase safely from the OpenScribe website.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.electronAPI.openExternal('http://localhost/openscribe/credits.php')}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0"
            title="Open Credits Store on Website"
          >
            <span>Buy Credits on Website</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Real-time Usage & Balance Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <div className={`p-3.5 rounded-xl border ${Number(user.cloud_credits || 0) <= 0 ? 'bg-rose-50/50 border-rose-200' : 'bg-slate-50 border-slate-200/60'}`}>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Available Balance</span>
            <span className={`text-lg font-black font-mono mt-0.5 block ${Number(user.cloud_credits || 0) <= 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              ${Number(user.cloud_credits || 0).toFixed(2)}
            </span>
            <span className={`text-[10px] font-semibold block mt-0.5 ${Number(user.cloud_credits || 0) <= 0 ? 'text-rose-500' : 'text-teal-600'}`}>
              {Number(user.cloud_credits || 0) <= 0 ? '0 dictations remaining' : `~${Math.round(Number(user.cloud_credits || 0) * 100)} dictations`}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Credits Used</span>
            <span className="text-lg font-black text-slate-700 font-mono mt-0.5 block">
              ${Number(user.cloud_usage_amount || 0).toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">
              {user.cloud_usage_count || 0} cloud dictations
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60 col-span-2 sm:col-span-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Account Mode</span>
            <span className="text-xs font-bold text-teal-800 uppercase font-mono mt-1 block">
              {user.plan_type === 'cloud_paid' ? 'Cloud Paid' : 'BYOK Free'}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Synced with website
            </span>
          </div>
        </div>
      </div>

      {/* Cloud & Server Sync Card */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Cloud Sync & Backup</h3>
              <p className="text-xs text-slate-500">
                Your dictated text and meeting summaries automatically sync to the server.
              </p>
            </div>
          </div>
          <span className="flex items-center gap-1.5 text-xs text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Sync Active
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs text-slate-600 space-y-1 font-mono">
          <div className="flex justify-between">
            <span className="text-slate-400">Server Endpoint:</span>
            <span className="font-semibold text-slate-800">http://localhost/openscribe/api</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Auth Token:</span>
            <span className="font-semibold text-slate-800">
              {authToken ? `${authToken.slice(0, 10)}...${authToken.slice(-6)}` : 'None'}
            </span>
          </div>
        </div>
      </div>

      {/* Account Switching & Sign Out Card */}
      <div className="p-6 rounded-2xl bg-rose-50/50 border border-rose-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-rose-950 flex items-center gap-2">
            <LogOut className="w-4 h-4 text-rose-600" />
            <span>Switch Account / Sign Out</span>
          </h3>
          <p className="text-xs text-rose-700/80 mt-1 max-w-md">
            Signing out will disconnect your session from this PC so you can log in as a different user or register a new account.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={loggingOut}
          className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
        >
          {loggingOut ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Signing out...</span>
            </>
          ) : (
            <>
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
