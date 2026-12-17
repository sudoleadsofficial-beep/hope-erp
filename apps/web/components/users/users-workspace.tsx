'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, Mail, RefreshCw, RotateCcw, Send, ShieldAlert, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { IS_DEMO_MODE, hospitalApi } from '@/lib/api';
import type { HospitalUser, InvitationStatus, UserInvitation } from '@/types/hospital';

const initialUsers: HospitalUser[] = [
  {
    id: 'U001',
    name: 'Ahmed Khan',
    email: 'ahmed.khan@zmhospital.com',
    role: 'Admin',
    phone: '03001234567',
    department: 'Administration',
    joinDate: '01-01-2024',
    status: 'Active',
  },
  {
    id: 'U002',
    name: 'Dr. Aisha Malik',
    email: 'dr.aisha@zmhospital.com',
    role: 'Doctor',
    phone: '03415678901',
    department: 'Gynecology',
    joinDate: '15-02-2024',
    status: 'Active',
  },
  {
    id: 'U003',
    name: 'Fatima Hassan',
    email: 'fatima.hassan@zmhospital.com',
    role: 'Receptionist',
    phone: '03209876543',
    department: 'Front Desk',
    joinDate: '20-02-2024',
    status: 'Active',
  },
  {
    id: 'U004',
    name: 'Mohammad Ali',
    email: 'mohammad.ali@zmhospital.com',
    role: 'Pharmacist',
    phone: '03001111111',
    department: 'Pharmacy',
    joinDate: '10-03-2024',
    status: 'Active',
  },
];

type InviteFormState = {
  name: string;
  email: string;
  phone: string;
  department: string;
  role: HospitalUser['role'];
};

const EMPTY_INVITE_FORM: InviteFormState = {
  name: '',
  email: '',
  phone: '',
  department: '',
  role: 'Staff',
};

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getInvitationBadgeClasses(status: InvitationStatus): string {
  switch (status) {
    case 'PENDING':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'ACCEPTED':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'EXPIRED':
      return 'bg-gray-100 text-gray-700 border-gray-300';
    case 'REVOKED':
      return 'bg-red-50 text-red-700 border-red-200';
  }
}

function formatInvitationStatusLabel(status: InvitationStatus): string {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'ACCEPTED':
      return 'Accepted';
    case 'EXPIRED':
      return 'Expired';
    case 'REVOKED':
      return 'Revoked';
  }
}

export function UsersWorkspace() {
  const [users, setUsers] = useState<HospitalUser[]>(IS_DEMO_MODE ? initialUsers : []);
  const [invitations, setInvitations] = useState<UserInvitation[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(!IS_DEMO_MODE);

  const [selectedUser, setSelectedUser] = useState<HospitalUser | null>(null);
  const [editingUser, setEditingUser] = useState<HospitalUser | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [inviteStatusFilter, setInviteStatusFilter] = useState<'ALL' | InvitationStatus>('ALL');

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [inviteForm, setInviteForm] = useState<InviteFormState>(EMPTY_INVITE_FORM);
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteFormError, setInviteFormError] = useState('');

  const [formData, setFormData] = useState<Partial<HospitalUser>>({});
  const [formError, setFormError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const [actionInviteId, setActionInviteId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [userList, invitationList] = await Promise.all([
        hospitalApi.users(),
        hospitalApi.invitations(),
      ]);
      setUsers(userList);
      setInvitations(invitationList);
    } catch (error) {
      console.error('Failed to load users and invitations', error);
      setBanner({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to load user management data',
      });
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredInvitations = invitations.filter((inv) => {
    const matchesStatus = inviteStatusFilter === 'ALL' || inv.status === inviteStatusFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesQuery =
      !q ||
      inv.name.toLowerCase().includes(q) ||
      inv.email.toLowerCase().includes(q) ||
      inv.role.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const pendingCount = invitations.filter((i) => i.status === 'PENDING').length;
  const acceptedCount = invitations.filter((i) => i.status === 'ACCEPTED').length;
  const expiredCount = invitations.filter((i) => i.status === 'EXPIRED').length;
  const revokedCount = invitations.filter((i) => i.status === 'REVOKED').length;

  const handleOpenInviteModal = () => {
    setInviteForm(EMPTY_INVITE_FORM);
    setInviteFormError('');
    setIsInviteModalOpen(true);
  };

  const handleSendInvitation = async () => {
    setInviteFormError('');
    const trimmedName = inviteForm.name.trim();
    const trimmedEmail = inviteForm.email.trim();

    if (!trimmedName) {
      setInviteFormError('Full name is required.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setInviteFormError('Please enter a valid email address.');
      return;
    }

    setInviteSubmitting(true);
    try {
      const created = await hospitalApi.createInvitation({
        name: trimmedName,
        email: trimmedEmail,
        role: inviteForm.role,
        phone: inviteForm.phone.trim() || undefined,
        department: inviteForm.department.trim() || undefined,
      });
      setInvitations((prev) => [created, ...prev]);
      setIsInviteModalOpen(false);
      setInviteForm(EMPTY_INVITE_FORM);
      setBanner({
        type: 'success',
        message: `Invitation email sent to ${created.email}. The link will expire in 48 hours.`,
      });
    } catch (error) {
      setInviteFormError(error instanceof Error ? error.message : 'Failed to send invitation');
    } finally {
      setInviteSubmitting(false);
    }
  };

  const handleResendInvitation = async (invitation: UserInvitation) => {
    setBanner(null);
    setActionInviteId(invitation.id);
    try {
      const updated = await hospitalApi.resendInvitation(invitation.id);
      setInvitations((prev) => prev.map((inv) => (inv.id === updated.id ? updated : inv)));
      setBanner({
        type: 'success',
        message: `A new invitation email was sent to ${updated.email}. The previous link has been invalidated and expiration reset to 48 hours.`,
      });
    } catch (error) {
      setBanner({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to resend invitation',
      });
    } finally {
      setActionInviteId(null);
    }
  };

  const handleRevokeInvitation = async (invitation: UserInvitation) => {
    if (!confirm(`Revoke the pending invitation for ${invitation.name} (${invitation.email})? The existing invitation link will stop working immediately.`)) {
      return;
    }

    setBanner(null);
    setActionInviteId(invitation.id);
    try {
      const updated = await hospitalApi.revokeInvitation(invitation.id);
      setInvitations((prev) => prev.map((inv) => (inv.id === updated.id ? updated : inv)));
      setBanner({
        type: 'success',
        message: `Invitation for ${updated.email} has been revoked.`,
      });
    } catch (error) {
      setBanner({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to revoke invitation',
      });
    } finally {
      setActionInviteId(null);
    }
  };

  const handleEditUser = (user: HospitalUser) => {
    setEditingUser(user);
    setFormData(user);
    setFormError('');
    setDeleteError('');
    setUserPassword('');
    setIsEditModalOpen(true);
  };

  const handleSaveEditUser = async () => {
    if (!editingUser) return;
    if (!formData.name?.trim() || !formData.email?.trim()) {
      setFormError('Name and Email are required.');
      return;
    }

    setEditSubmitting(true);
    setFormError('');
    try {
      const savedUser = await hospitalApi.updateUser(
        editingUser.id,
        formData as HospitalUser,
        userPassword || undefined
      );
      setUsers((prev) => prev.map((u) => (u.id === editingUser.id ? savedUser : u)));
      setIsEditModalOpen(false);
      setEditingUser(null);
      setSelectedUser(null);
      setFormData({});
      setUserPassword('');
      setBanner({
        type: 'success',
        message: `Updated user account for ${savedUser.name}.`,
      });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Failed to update user');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return;

    setDeleteSubmitting(true);
    setDeleteError('');
    try {
      await hospitalApi.deleteUser(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setSelectedUser(null);
      setBanner({
        type: 'success',
        message: 'User account deleted successfully.',
      });
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Failed to delete user');
    } finally {
      setDeleteSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div
          className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {banner.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600" />
            ) : (
              <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
            )}
            <span>{banner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-medium opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* User Directory Card */}
      <div className="rounded-lg border border-gray-300 bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#263548]">User Accounts</h2>
            <p className="text-xs text-gray-500">
              Active and managed staff accounts. New employees are onboarded via secure email invitation.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={isLoadingData}>
              <RefreshCw className={`h-4 w-4 mr-1.5 ${isLoadingData ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button onClick={handleOpenInviteModal}>
              <Mail className="h-4 w-4 mr-1.5" />
              Invite User
            </Button>
          </div>
        </div>

        <div className="mb-6 flex gap-4">
          <Input
            placeholder="Search users or invitations by name, email, or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1"
          />
          <Button variant="outline" onClick={() => setSearchTerm('')}>Clear</Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-300 bg-gray-50">
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">ID</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Name</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Email</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Role</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Department</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-gray-300 hover:bg-gray-50 cursor-pointer"
                  onClick={() => {
                    setDeleteError('');
                    setSelectedUser(user);
                  }}
                >
                  <td className="border border-gray-300 px-4 py-2 font-medium text-xs text-gray-600">{user.id}</td>
                  <td className="border border-gray-300 px-4 py-2">{user.name}</td>
                  <td className="border border-gray-300 px-4 py-2">{user.email}</td>
                  <td className="border border-gray-300 px-4 py-2">{user.role}</td>
                  <td className="border border-gray-300 px-4 py-2">{user.department || '—'}</td>
                  <td className="border border-gray-300 px-4 py-2 font-semibold">
                    <span
                      className={
                        user.status === 'Active'
                          ? 'text-[#25845B]'
                          : user.status === 'Inactive'
                          ? 'text-[#D99A32]'
                          : 'text-[#D9534F]'
                      }
                    >
                      {user.status}
                    </span>
                  </td>
                </tr>
              ))}
              {!isLoadingData && filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="border border-gray-300 px-4 py-6 text-center text-sm text-gray-500">
                    No matching user accounts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Invitations Management Card */}
      <div className="rounded-lg border border-gray-300 bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#263548]">User Invitations</h2>
            <p className="text-xs text-gray-500">
              Track pending, accepted, expired, and revoked onboarding invitations. Invitation links expire after 48 hours.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                { key: 'ALL', label: `All (${invitations.length})` },
                { key: 'PENDING', label: `Pending (${pendingCount})` },
                { key: 'EXPIRED', label: `Expired (${expiredCount})` },
                { key: 'ACCEPTED', label: `Accepted (${acceptedCount})` },
                { key: 'REVOKED', label: `Revoked (${revokedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setInviteStatusFilter(tab.key)}
                className={`rounded-md border px-2.5 py-1 font-medium transition ${
                  inviteStatusFilter === tab.key
                    ? 'border-[#2457A7] bg-[#2457A7] text-white'
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-300 bg-gray-50">
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Recipient</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Role</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Department</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Invited By</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Status</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold">Timeline</th>
                <th className="border border-gray-300 px-4 py-2 text-right text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvitations.map((inv) => {
                const busy = actionInviteId === inv.id;
                const canResend = inv.status === 'PENDING' || inv.status === 'EXPIRED';
                const canRevoke = inv.status === 'PENDING';

                return (
                  <tr key={inv.id} className="border-b border-gray-300 hover:bg-gray-50">
                    <td className="border border-gray-300 px-4 py-2.5">
                      <div className="font-medium text-gray-900">{inv.name}</div>
                      <div className="text-xs text-gray-500">{inv.email}</div>
                    </td>
                    <td className="border border-gray-300 px-4 py-2.5 text-sm">{inv.role}</td>
                    <td className="border border-gray-300 px-4 py-2.5 text-sm">{inv.department || '—'}</td>
                    <td className="border border-gray-300 px-4 py-2.5 text-sm text-gray-700">
                      {inv.invitedBy?.name || 'Administrator'}
                    </td>
                    <td className="border border-gray-300 px-4 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getInvitationBadgeClasses(
                          inv.status
                        )}`}
                      >
                        {inv.status === 'PENDING' && <Clock className="h-3 w-3" />}
                        {inv.status === 'ACCEPTED' && <CheckCircle2 className="h-3 w-3" />}
                        {inv.status === 'REVOKED' && <XCircle className="h-3 w-3" />}
                        {formatInvitationStatusLabel(inv.status)}
                      </span>
                    </td>
                    <td className="border border-gray-300 px-4 py-2.5 text-xs text-gray-600">
                      {inv.status === 'ACCEPTED' && (
                        <div>Accepted: {formatDateTime(inv.acceptedAt)}</div>
                      )}
                      {inv.status === 'REVOKED' && (
                        <div>Revoked: {formatDateTime(inv.revokedAt)}</div>
                      )}
                      {inv.status === 'PENDING' && (
                        <div>Expires: {formatDateTime(inv.expiresAt)}</div>
                      )}
                      {inv.status === 'EXPIRED' && (
                        <div>Expired: {formatDateTime(inv.expiresAt)}</div>
                      )}
                      <div className="text-[11px] text-gray-400">Sent: {formatDateTime(inv.createdAt)}</div>
                    </td>
                    <td className="border border-gray-300 px-4 py-2.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {canResend && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleResendInvitation(inv)}
                          >
                            {busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5 mr-1" />
                            )}
                            Resend
                          </Button>
                        )}
                        {canRevoke && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            className="text-[#D9534F] hover:text-[#C9302C]"
                            onClick={() => void handleRevokeInvitation(inv)}
                          >
                            Revoke
                          </Button>
                        )}
                        {!canResend && !canRevoke && (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!isLoadingData && filteredInvitations.length === 0 && (
                <tr>
                  <td colSpan={7} className="border border-gray-300 px-4 py-6 text-center text-sm text-gray-500">
                    No invitations found. Click <strong>Invite User</strong> above to onboard a new employee.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View User Details Dialog */}
      <Dialog open={!!selectedUser} onOpenChange={() => { setSelectedUser(null); setDeleteError(''); }}>
        <DialogContent className="max-w-2xl bg-white">
          <DialogHeader className="border-b pb-4">
            <DialogTitle>User Information</DialogTitle>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold text-gray-700">User ID:</p>
                  <p className="text-gray-900 text-sm">{selectedUser.id}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Name:</p>
                  <p className="text-gray-900">{selectedUser.name}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Email:</p>
                  <p className="text-gray-900">{selectedUser.email}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Phone:</p>
                  <p className="text-gray-900">{selectedUser.phone || '—'}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Role:</p>
                  <p className="text-gray-900">{selectedUser.role}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Department:</p>
                  <p className="text-gray-900">{selectedUser.department || '—'}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Join Date:</p>
                  <p className="text-gray-900">{selectedUser.joinDate}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Status:</p>
                  <p
                    className={`font-semibold ${
                      selectedUser.status === 'Active'
                        ? 'text-green-700'
                        : selectedUser.status === 'Inactive'
                        ? 'text-yellow-700'
                        : 'text-red-700'
                    }`}
                  >
                    {selectedUser.status}
                  </p>
                </div>
              </div>

              {deleteError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {deleteError}
                </div>
              )}

              <div className="flex gap-3 justify-end pt-4 border-t">
                <Button variant="outline" onClick={() => setSelectedUser(null)}>
                  Close
                </Button>
                <Button variant="outline" onClick={() => handleEditUser(selectedUser)}>
                  Edit
                </Button>
                <Button
                  variant="outline"
                  disabled={deleteSubmitting}
                  className="text-[#D9534F] hover:text-[#C9302C]"
                  onClick={() => void handleDeleteUser(selectedUser.id)}
                >
                  {deleteSubmitting ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Invite User Dialog (Replaces Manual Password-Based Creation) */}
      <Dialog
        open={isInviteModalOpen}
        onOpenChange={(open) => {
          setIsInviteModalOpen(open);
          if (!open) {
            setInviteFormError('');
            setInviteForm(EMPTY_INVITE_FORM);
          }
        }}
      >
        <DialogContent className="max-w-2xl bg-white">
          <DialogHeader>
            <DialogTitle>Invite New User</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
              An invitation email with a single-use password setup link (valid for <strong>48 hours</strong>) will be sent to the employee. Their account will be created and activated once they set their own private password.
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="invite-name">Name *</Label>
                <Input
                  id="invite-name"
                  value={inviteForm.name}
                  onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                  placeholder="Full Name"
                  disabled={inviteSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="invite-email">Email *</Label>
                <Input
                  id="invite-email"
                  type="email"
                  value={inviteForm.email}
                  onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                  placeholder="employee@hopehospital.com"
                  disabled={inviteSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="invite-phone">Phone (Optional)</Label>
                <Input
                  id="invite-phone"
                  value={inviteForm.phone}
                  onChange={(e) => setInviteForm({ ...inviteForm, phone: e.target.value })}
                  placeholder="Phone number"
                  disabled={inviteSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="invite-role">Role *</Label>
                <select
                  id="invite-role"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                  value={inviteForm.role}
                  onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value as HospitalUser['role'] })}
                  disabled={inviteSubmitting}
                >
                  <option value="Admin">Admin</option>
                  <option value="Doctor">Doctor</option>
                  <option value="Receptionist">Receptionist</option>
                  <option value="Pharmacist">Pharmacist</option>
                  <option value="Staff">Staff</option>
                </select>
              </div>
              <div className="col-span-2">
                <Label htmlFor="invite-department">Department (Optional)</Label>
                <Input
                  id="invite-department"
                  value={inviteForm.department}
                  onChange={(e) => setInviteForm({ ...inviteForm, department: e.target.value })}
                  placeholder="e.g. Cardiology, Pharmacy, Front Desk"
                  disabled={inviteSubmitting}
                />
              </div>
            </div>

            {inviteFormError && (
              <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                <p className="font-semibold mb-1">Unable to send invitation:</p>
                <ul className="space-y-0.5">
                  {inviteFormError.split('\n').map((msg, i) => (
                    <li key={i} className="flex gap-1.5">
                      <span>•</span>
                      <span>{msg}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex gap-3 justify-end pt-4 border-t">
              <Button variant="outline" onClick={() => setIsInviteModalOpen(false)} disabled={inviteSubmitting}>
                Cancel
              </Button>
              <Button onClick={() => void handleSendInvitation()} disabled={inviteSubmitting}>
                {inviteSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                    Sending Invitation...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-1.5" />
                    Send Invitation
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog
        open={isEditModalOpen}
        onOpenChange={(open) => {
          setIsEditModalOpen(open);
          if (!open) {
            setFormError('');
            setUserPassword('');
          }
        }}
      >
        <DialogContent className="max-w-2xl bg-white">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-name">Name *</Label>
                <Input
                  id="edit-name"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-email">Email *</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-phone">Phone</Label>
                <Input
                  id="edit-phone"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-role">Role *</Label>
                <select
                  id="edit-role"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                  value={formData.role || 'Staff'}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as HospitalUser['role'] })}
                >
                  <option value="Admin">Admin</option>
                  <option value="Doctor">Doctor</option>
                  <option value="Receptionist">Receptionist</option>
                  <option value="Pharmacist">Pharmacist</option>
                  <option value="Staff">Staff</option>
                </select>
              </div>
              <div>
                <Label htmlFor="edit-department">Department</Label>
                <Input
                  id="edit-department"
                  value={formData.department || ''}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-status">Status</Label>
                <select
                  id="edit-status"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                  value={formData.status || 'Active'}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as HospitalUser['status'] })}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
              <div className="col-span-2">
                <Label htmlFor="edit-password">Reset Password (Optional)</Label>
                <Input
                  id="edit-password"
                  type="password"
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder="Leave blank to keep current password"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Only fill this if you want to reset an existing user&apos;s password. Min 8 characters with uppercase, lowercase, and a number.
                </p>
              </div>
            </div>
            {formError && (
              <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                <p className="font-semibold mb-1">Please fix the following:</p>
                <ul className="space-y-0.5">
                  {formError.split('\n').map((msg, i) => (
                    <li key={i} className="flex gap-1.5">
                      <span>•</span>
                      <span>{msg}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex gap-3 justify-end pt-4 border-t">
              <Button variant="outline" onClick={() => setIsEditModalOpen(false)} disabled={editSubmitting}>
                Cancel
              </Button>
              <Button onClick={() => void handleSaveEditUser()} disabled={editSubmitting}>
                {editSubmitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
