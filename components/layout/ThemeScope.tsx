export default function ThemeScope({ theme, children }: { theme: string; children: React.ReactNode }) {
  return <div className="theme-scope" data-theme={theme}>{children}</div>;
}
