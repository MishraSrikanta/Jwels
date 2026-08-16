/**
 * Applies a theme by writing `data-theme` on <html>. Everything visual keys off
 * that single attribute — see index.css for the token sets.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { collections } from '@config';

export type ThemeName = 'gold' | 'silver' | 'diamond' | 'console' | 'platform';

export interface ThemeMeta {
  name: ThemeName;
  label: string;
  tagline: string;
  /** Swatch used in theme switchers and the developer permission matrix. */
  swatch: string;
  metaColor: string;
}

/**
 * Labels, taglines and swatches come from the shared config so a rebrand only
 * touches one file. The colour *tokens* themselves live in index.css, since
 * they are a design system rather than content.
 */
export const THEMES: Record<'gold' | 'silver' | 'diamond', ThemeMeta> = Object.fromEntries(
  (['gold', 'silver', 'diamond'] as const).map((name) => [name, { name, ...collections[name] }]),
) as Record<'gold' | 'silver' | 'diamond', ThemeMeta>;

interface ThemeValue {
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
}

const ThemeContext = createContext<ThemeValue>({ theme: 'gold', setTheme: () => {} });

export function ThemeProvider({
  children,
  initial = 'gold',
}: {
  children: ReactNode;
  initial?: ThemeName;
}) {
  const [theme, setTheme] = useState<ThemeName>(initial);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    const color = THEMES[theme as keyof typeof THEMES]?.metaColor
      ?? (theme === 'platform' ? '#0c0d10' : '#f6f5f3');
    meta?.setAttribute('content', color);
  }, [theme]);

  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

/** Declarative one-shot theme lock for a route subtree. */
export function ThemeScope({ theme, children }: { theme: ThemeName; children: ReactNode }) {
  const { setTheme } = useTheme();
  useEffect(() => { setTheme(theme); }, [theme, setTheme]);
  return <>{children}</>;
}
