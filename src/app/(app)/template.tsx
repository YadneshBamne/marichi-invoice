// A template re-mounts on every navigation, so each page eases in (rises a little and fades) instead of snapping. Also what lines old page content up with the content column.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
