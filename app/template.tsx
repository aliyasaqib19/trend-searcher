/** Re-mounts on every navigation, so each page fades in. Pure CSS: works before JS loads, off under reduced motion. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-ts-page-in">{children}</div>;
}
