import IdentityWidget from "../components/auth/IdentityWidget";
import PremiumWorldShell from "../components/shared/PremiumWorldShell";

export default function PortalShell({ children }) {
  return (
    <PremiumWorldShell showNavigation={false}>
      <section className="living-page portal-layout premium-portal-layout">
        <IdentityWidget />
        <div className="portal-content">
          {children}
        </div>
      </section>
    </PremiumWorldShell>
  );
}
