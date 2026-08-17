/**
 * Logins for a client.
 *
 * The developer can issue a new ID for any customer at any time, reset a
 * password, suspend a login or remove one. Every issue path returns the
 * plaintext once and never again — see `CredentialsPanel`.
 */
import { useState } from 'react';
import {
  Ban, CircleCheck, KeyRound, Trash2, UserPlus,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { relative, titleCase } from '../lib/format';
import {
  Badge, Button, EmptyState, Field, Input, Modal, Select, Table, Td, Th, useToast,
} from '../components/ui';
import { CredentialsPanel, MAIL_DOMAIN, type IssuedCredential } from './Onboarding';

export interface ClientUser {
  id: string;
  userId?: string;
  name: string;
  email: string;
  role: 'owner' | 'staff';
  active?: boolean;
  mustChangePassword?: boolean;
  lastLoginAt?: string | null;
}

/* ------------------------------------------------------------- issue a login */

function NewLogin({
  businessId, businessName, businessSlug, onClose, onIssued,
}: {
  businessId: string; businessName?: string; businessSlug?: string;
  onClose: () => void; onIssued: () => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', role: 'staff', email: '' });
  const [saving, setSaving] = useState(false);
  const [issued, setIssued] = useState<IssuedCredential | null>(null);

  const preview = businessSlug
    ? `${form.role === 'owner' ? 'owner' : 'staff'}@${businessSlug}.${MAIL_DOMAIN}`
    : `<role>@<brand>.${MAIL_DOMAIN}`;

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.post<{ user: ClientUser; credentials: IssuedCredential }>(
        `/developer/businesses/${businessId}/users`,
        { name: form.name, role: form.role, email: form.email.trim() || null, password: null },
      );
      setIssued(res.credentials);
      toast.push('Login issued. Hand the credentials over now.', 'success');
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (issued) {
    return (
      <Modal open onClose={onIssued} size="sm" title="Login issued"
        footer={<Button onClick={onIssued}>I have saved these</Button>}>
        <CredentialsPanel credentials={[issued]} businessName={businessName} />
      </Modal>
    );
  }

  return (
    <Modal
      open onClose={onClose} size="sm"
      title="New login"
      description={businessName ? `A new sign-in for ${businessName}.` : 'A new sign-in for this client.'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={saving} disabled={form.name.trim().length < 2}>Issue login</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name" required>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Priya R" autoFocus />
        </Field>
        <Field label="Role" hint="Staff can bill but cannot change settings or prices">
          <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="staff">Staff</option>
            <option value="owner">Owner</option>
          </Select>
        </Field>
        <Field label="Login email" hint={form.email ? 'They will sign in with this address' : `Left blank, the platform issues ${preview}`}>
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder={preview} />
        </Field>
        <p className="rounded-card border border-line bg-raised/40 p-3.5 text-[0.78rem] leading-relaxed text-muted">
          The password is generated, shown to you once, and must be replaced by the holder the first
          time they sign in.
        </p>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------ reset password */

function ResetPassword({
  businessId, businessName, user, onClose, onDone,
}: {
  businessId: string; businessName?: string; user: ClientUser;
  onClose: () => void; onDone: () => void;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [issued, setIssued] = useState<IssuedCredential | null>(null);

  const reset = async () => {
    setSaving(true);
    try {
      const res = await api.post<{ credentials: IssuedCredential }>(
        `/developer/businesses/${businessId}/users/${user.id}/reset-password`, { password: null },
      );
      setIssued({ ...res.credentials, name: user.name, role: user.role });
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (issued) {
    return (
      <Modal open onClose={onDone} size="sm" title="Password reset"
        footer={<Button onClick={onDone}>I have saved these</Button>}>
        <CredentialsPanel
          credentials={[issued]}
          businessName={businessName}
          note="Every session belonging to this login has been signed out. This password is shown once and must be replaced on next sign-in."
        />
      </Modal>
    );
  }

  return (
    <Modal
      open onClose={onClose} size="sm"
      title="Reset password"
      description={`A new temporary password will be issued for ${user.name}.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={reset} loading={saving} icon={!saving ? <KeyRound size={15} /> : undefined}>
            Reset and issue
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-[0.86rem] leading-relaxed text-muted">
        <p>
          <span className="font-mono text-ink">{user.email}</span> will be signed out of every device
          immediately, and must set a new password before the console loads again.
        </p>
        <p>You do not choose the password — it is generated and shown to you once.</p>
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------------- the panel */

export default function ClientAccess({
  businessId, businessName, businessSlug, users, onChanged,
}: {
  businessId: string; businessName?: string; businessSlug?: string;
  users: ClientUser[]; onChanged: () => void;
}) {
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [resetting, setResetting] = useState<ClientUser | null>(null);

  const owners = users.filter((u) => u.role === 'owner' && u.active !== false);

  const patch = async (user: ClientUser, body: any, message: string) => {
    try {
      await api.patch(`/developer/businesses/${businessId}/users/${user.id}`, body);
      toast.push(message, 'success');
      onChanged();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    }
  };

  const remove = async (user: ClientUser) => {
    if (user.role === 'owner' && owners.length <= 1) {
      toast.push('This is the only owner — issue another before removing this one.', 'error');
      return;
    }
    if (!window.confirm(`Remove ${user.name}'s login? They lose access immediately.`)) return;
    try {
      await api.del(`/developer/businesses/${businessId}/users/${user.id}`);
      toast.push('Login removed.', 'success');
      onChanged();
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.84rem] text-muted">
          {users.length} login{users.length === 1 ? '' : 's'} on this client
        </p>
        <Button size="sm" icon={<UserPlus size={14} />} onClick={() => setCreating(true)}>
          New login
        </Button>
      </div>

      {!users.length ? (
        <EmptyState
          title="No logins on this client"
          body="Issue one and the holder can sign in, set their own password and finish their store setup."
          action={<Button onClick={() => setCreating(true)}>New login</Button>}
        />
      ) : (
        <Table>
          <thead>
            <tr><Th>Name</Th><Th>Email</Th><Th>Role</Th><Th>State</Th><Th>Last sign-in</Th><Th /></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="transition-colors hover:bg-raised/40">
                <Td>
                  <p className="font-medium text-ink">{u.name}</p>
                  {u.userId && <p className="font-mono text-[0.68rem] text-faint">{u.userId}</p>}
                </Td>
                <Td className="text-muted">{u.email}</Td>
                <Td>
                  <Select
                    value={u.role}
                    onChange={(e) => patch(u, { role: e.target.value }, 'Role updated.')}
                    disabled={u.role === 'owner' && owners.length <= 1}
                    className="h-9 w-28 text-[0.8rem]"
                  >
                    <option value="owner">Owner</option>
                    <option value="staff">Staff</option>
                  </Select>
                </Td>
                <Td>
                  {u.active === false
                    ? <Badge tone="critical" dot>Suspended</Badge>
                    : u.mustChangePassword
                      ? <Badge tone="warning" dot>Not activated</Badge>
                      : <Badge tone="positive" dot>Active</Badge>}
                </Td>
                <Td className="whitespace-nowrap text-[0.8rem] text-muted">
                  {u.lastLoginAt ? relative(u.lastLoginAt) : 'Never'}
                </Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setResetting(u)} title="Reset password">
                      <KeyRound size={13} />
                    </Button>
                    <Button
                      size="sm" variant="ghost"
                      onClick={() => patch(u, { active: u.active === false },
                        u.active === false ? 'Login restored.' : 'Login suspended.')}
                      title={u.active === false ? 'Restore' : 'Suspend'}
                    >
                      {u.active === false ? <CircleCheck size={13} /> : <Ban size={13} />}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => remove(u)} title="Remove">
                      <Trash2 size={13} />
                    </Button>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <p className="mt-5 rounded-card border border-line bg-raised/50 p-4 text-[0.8rem] leading-relaxed text-muted">
        A reset signs the holder out everywhere and forces a new password on next sign-in.
        Roles are enforced server-side — <span className="font-mono text-ink">{titleCase('staff')}</span> can
        bill but cannot change settings, prices or storefront copy.
      </p>

      {creating && (
        <NewLogin
          businessId={businessId}
          businessName={businessName}
          businessSlug={businessSlug}
          onClose={() => setCreating(false)}
          onIssued={() => { setCreating(false); onChanged(); }}
        />
      )}

      {resetting && (
        <ResetPassword
          businessId={businessId}
          businessName={businessName}
          user={resetting}
          onClose={() => setResetting(null)}
          onDone={() => { setResetting(null); onChanged(); }}
        />
      )}
    </>
  );
}
