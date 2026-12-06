import { demoLogin } from "@/app/demo/actions";
import { DEMO_ACCOUNTS, DEMO_ROLES, demoEnabled } from "@/server/demo";

/** Three one-click sign-ins to the demo accounts. Renders nothing unless demo mode is on. */
export function DemoLogin() {
  if (!demoEnabled()) return null;
  return (
    <form action={demoLogin} className="mt-6 border-t border-hair pt-5">
      <p className="mb-3 text-sm font-medium">Just looking around? Try a demo account</p>
      <div className="grid grid-cols-3 gap-2">
        {DEMO_ROLES.map((r) => <button key={r} name="role" value={r} className="btn btn-ghost btn-sm">{DEMO_ACCOUNTS[r].label}</button>)}
      </div>
    </form>
  );
}
