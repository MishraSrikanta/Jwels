/**
 * Activation — the first thing the holder of a platform-issued login sees.
 *
 * The developer console creates the business and generates the owner's email
 * and a temporary password. That account comes back from `/auth/login` with
 * `mustChangePassword: true`, and the server refuses every route except this
 * one until the password is replaced. Once it is, the owner lands in the setup
 * wizard and fills in their own brand data.
 */
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ThemeScope } from '../theme/ThemeProvider';
import { Button, Field, Input, JewelGlyph, useToast } from '../components/ui';
import LoadingScreen from '../components/LoadingScreen';
import { platform, SHOP_LOADING_NAME } from '@config';

const MIN_LENGTH = 8;

export default function Activate() {
  const { user, business, loading, refresh, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  // Login forwards the temporary password in router state so the holder does
  // not have to retype what they typed thirty seconds ago. It is never stored.
  const forwarded = (location.state as { temporaryPassword?: string } | null)?.temporaryPassword;

  const [currentPassword, setCurrentPassword] = useState(forwarded ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <LoadingScreen label={SHOP_LOADING_NAME} />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'developer') return <Navigate to="/dev" replace />;
  // Already activated — nothing to do here.
  if (!user.mustChangePassword) return <Navigate to="/app" replace />;

  const tooShort = password.length > 0 && password.length < MIN_LENGTH;
  const mismatch = confirm.length > 0 && confirm !== password;
  const reused = password.length > 0 && password === currentPassword;
  const ready = password.length >= MIN_LENGTH && confirm === password && !reused && currentPassword.length > 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    try {
      await api.post('/auth/change-password', { currentPassword, password });
      await refresh();
      toast.push('Password set. Let us get your store on its feet.', 'success');
      // OwnerLayout sends them to /app/setup while onboarding is incomplete.
      navigate('/app', { replace: true });
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemeScope theme="console">
      <div className="min-h-screen bg-canvas">
        <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-14">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <JewelGlyph size={38} />

            <p className="script-accent mt-6">Welcome</p>
            <h1 className="display mt-2 text-[2.4rem] text-ink">Choose your password</h1>
            <p className="mt-3 text-[0.92rem] leading-relaxed text-muted">
              {business?.name ? <>{business.name} has been created for you on {platform.name}. </> : null}
              The password you were issued is temporary. Replace it now and it stops working —
              every other session signs out with it.
            </p>

            <div className="mt-6 rounded-card border border-line bg-raised/50 p-4">
              <p className="font-ui text-micro uppercase tracking-[0.14em] text-faint">Signing in as</p>
              <p className="mt-1 text-[0.92rem] text-ink">{user.email}</p>
              {user.userId && <p className="font-mono text-[0.72rem] text-faint">{user.userId}</p>}
            </div>

            <form onSubmit={submit} className="mt-8 space-y-5">
              <Field label="Temporary password" required>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="As issued to you"
                  autoComplete="current-password"
                  autoFocus={!forwarded}
                  required
                />
              </Field>

              <Field
                label="New password"
                required
                hint={`At least ${MIN_LENGTH} characters`}
                error={tooShort ? `Use at least ${MIN_LENGTH} characters` : reused ? 'Pick something other than the temporary password' : undefined}
              >
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  autoFocus={Boolean(forwarded)}
                  required
                />
              </Field>

              <Field label="Confirm new password" required error={mismatch ? 'The two do not match' : undefined}>
                <Input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                />
              </Field>

              <Button type="submit" size="lg" loading={busy} disabled={!ready} className="w-full"
                icon={!busy ? <ArrowRight size={15} /> : undefined}>
                Set password and continue
              </Button>
            </form>

            <p className="mt-6 flex items-start gap-2 rounded-card border border-line bg-raised/50 p-3.5 text-[0.76rem] leading-relaxed text-muted">
              <ShieldCheck size={13} className="mt-0.5 shrink-0 text-accent" />
              Next you will set your shop name, address, tax details and the collections you publish.
              Nothing is visible to customers until you finish.
            </p>

            <button
              onClick={signOut}
              className="mt-6 inline-flex items-center gap-2 text-[0.78rem] text-faint transition-colors hover:text-accent"
            >
              <KeyRound size={13} /> Sign in as someone else
            </button>
          </motion.div>
        </div>
      </div>
    </ThemeScope>
  );
}
