import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { COMPANY } from "@/lib/config";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  if (!(await getSession())) redirect("/login");
  return (
    <>
      {children}
      <footer className="itf-footer">
        <div className="itf-wrap">
          <span><b>{COMPANY.shortName}</b> · {COMPANY.tagline}</span>
          <span>IT helpdesk ext. [EXT] · HR [hr email] · {COMPANY.web}</span>
        </div>
      </footer>
    </>
  );
}
