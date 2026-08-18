/**
 * Sign-in for the owner console and the platform console.
 *
 * One door: email + password. The account decides where you land — developers
 * go to /dev, owners and staff to /app — and the sign-in response already
 * carries the user, their business and the resolved entitlements, so nothing
 * else has to be fetched before the console renders.
 *
 * A platform-issued account arrives with `mustChangePassword` set and is sent
 * to /app/activate to replace its temporary password first.
 */
import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ShieldAlert } from 'lucide-react';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ThemeScope } from '../theme/ThemeProvider';
import { Button, Field, Input, JewelGlyph, useToast } from '../components/ui';
import LoadingScreen from '../components/LoadingScreen';
import { copy, demoAccounts, images, platform, store, SHOP_LOADING_NAME } from '@config';

/**
 * Quick-login buttons for the seeded demo. Set `demoAccounts.showOnLogin: false`
 * in src/config/site.config.js to hide them entirely before a real deployment.
 */
const DEMO = demoAccounts.showOnLogin ? demoAccounts.accounts : [];

export default function Login() {
  const { user, loading, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  // A developer quick-login fills the email but never the password — the
  // platform console is one click away from every tenant's data, so the
  // password is always typed, right here, by hand.
  const [challenging, setChallenging] = useState<string | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  if (loading) return <LoadingScreen label={SHOP_LOADING_NAME} />;
  if (user) return <Navigate to={user.role === 'developer' ? '/dev' : '/app'} replace />;

  const goHome = () => navigate(`/store/${store.slug}`);

  const pickDemo = (e: React.MouseEvent, account: typeof DEMO[number]) => {
    if (account.role === 'developer') {
      setEmail(account.email);
      setPassword('');
      setChallenging(account.label);
      // Wait for the notice to mount before pulling focus into the field.
      requestAnimationFrame(() => passwordRef.current?.focus());
      return;
    }
    setChallenging(null);
    void submit(e, account);
  };

  const submit = async (e: React.FormEvent, creds?: { email: string; password: string }) => {
    e.preventDefault();
    setBusy(true);
    try {
      const attempted = creds?.password ?? password;
      const signedIn = await signIn(creds?.email ?? email, attempted);

      // A platform-issued account must replace its temporary password before
      // anything else. The password is forwarded in memory only, to save the
      // holder retyping it on the very next screen.
      if (signedIn.mustChangePassword) {
        navigate('/app/activate', { replace: true, state: { temporaryPassword: attempted } });
        return;
      }

      const from = (location.state as any)?.from;
      navigate(signedIn.role === 'developer' ? '/dev' : from ?? '/app', { replace: true });
    } catch (err) {
      toast.push((err as ApiError).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemeScope theme="console">
      <div className="grid min-h-screen lg:grid-cols-2">
        {/* ------------------------------------------------------- editorial */}
        <div className="relative hidden overflow-hidden lg:block">
          <img src={images.loginPanel} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/40 to-ink/20" />

          <div className="relative flex h-full flex-col justify-between p-12">
            <Link to={`/store/${store.slug}`} className="flex items-center gap-3">
              <JewelGlyph size={30} />
              <span className="font-display text-[1.3rem] uppercase tracking-[0.3em] text-white">
                {platform.name}
              </span>
            </Link>

            <div>
              <motion.h1
                className="display max-w-[14ch] text-display-sm text-white"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              >
                {copy.login.title}
              </motion.h1>
              <motion.p
                className="mt-5 max-w-[42ch] text-[1rem] leading-relaxed text-white/70"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {copy.login.body}
              </motion.p>
            </div>
          </div>
        </div>

        {/* ----------------------------------------------------------- form */}
        <div className="flex items-center justify-center bg-canvas px-6 py-14">
          <div className="w-full max-w-sm">
            <button onClick={goHome} className="mb-8 inline-flex items-center gap-2 text-[0.78rem] text-muted transition-colors hover:text-accent lg:mb-6">
              <ArrowLeft size={14} /> Back to the storefront
            </button>

            <div className="lg:hidden">
              <JewelGlyph size={34} />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="script-accent mt-8">{challenging ? 'Platform' : 'Sign in'}</p>
              <h2 className="display mt-2 text-[2.5rem] text-ink">
                {challenging ? 'Developer console' : copy.login.formTitle}
              </h2>
              <p className="mt-2 text-[0.9rem] text-muted">
                {challenging
                  ? `${challenging} manages every business on ${platform.name}. Enter the password to continue.`
                  : copy.login.formBody}
              </p>

              <AnimatePresence>
                {challenging && (
                  <motion.p
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-4 flex items-start gap-2 rounded-card border border-accent/30 bg-accent/[0.06] p-3.5 text-[0.78rem] leading-relaxed text-muted"
                  >
                    <ShieldAlert size={14} className="mt-0.5 shrink-0 text-accent" />
                    Platform accounts are never filled in for you. Attempts are rate-limited and written
                    to the audit log.
                  </motion.p>
                )}
              </AnimatePresence>

              <form onSubmit={submit} className="mt-8 space-y-5">
                <Field label="Email" required>
                  <Input type="email" value={email}
                    onChange={(e) => { setEmail(e.target.value); setChallenging(null); }}
                    placeholder="you@yourshop.com" autoComplete="username" autoFocus required />
                </Field>
                <Field label="Password" required>
                  <Input ref={passwordRef} type="password" value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••" autoComplete="current-password" required />
                </Field>

                <Button type="submit" size="lg" loading={busy} className="w-full"
                  icon={!busy ? <ArrowRight size={15} /> : undefined}>
                  Sign in
                </Button>
              </form>
            </motion.div>

            {/* -------------------------------------------------- demo keys */}
            {Boolean(DEMO.length) && (
              <div className="mt-10 border-t border-line pt-6">
                <p className="font-ui text-micro uppercase tracking-[0.14em] text-faint">Demo accounts</p>
                <div className="mt-3 space-y-1.5">
                  {DEMO.map((d) => (
                    <button
                      key={d.email}
                      onClick={(e) => pickDemo(e, d)}
                      disabled={busy}
                      className="flex w-full items-center justify-between gap-3 rounded-card border border-line px-3.5 py-2.5 text-left transition-colors hover:border-accent disabled:opacity-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[0.82rem] text-ink">{d.label}</span>
                        <span className="block truncate text-[0.7rem] text-faint">
                          {d.role === 'developer' ? 'Password required' : d.note}
                        </span>
                      </span>
                      {d.role === 'developer'
                        ? <ShieldAlert size={13} className="shrink-0 text-accent" />
                        : <ArrowRight size={13} className="shrink-0 text-faint" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ThemeScope>
  );
}
