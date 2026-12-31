import LivingTimeHeader from "./LivingTimeHeader";
import PortalNavigation from "../navigation/PortalNavigation";

export default function PremiumWorldShell({ children }) {
  return (
    <main className="premium-world-shell">
      <LivingTimeHeader />
      <PortalNavigation />
      <section className="premium-world-content">
        {children}
      </section>
    </main>
  );
}
