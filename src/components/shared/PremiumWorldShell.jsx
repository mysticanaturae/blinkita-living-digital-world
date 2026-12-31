import LivingTimeHeader from "./LivingTimeHeader";
import PortalNavigation from "../navigation/PortalNavigation";

export default function PremiumWorldShell({ children, showNavigation = true }) {
  return (
    <main className="premium-world-shell">
      <LivingTimeHeader />
      {showNavigation && <PortalNavigation />}
      <section className="premium-world-content">
        {children}
      </section>
    </main>
  );
}
