import CreatorDashboard from "../creator/CreatorDashboard";
import PortalNavigation from "../navigation/PortalNavigation";

export default function CreatorHouse() {
  return (
    <section className="creator-space">
      <PortalNavigation />
      <CreatorDashboard />
    </section>
  );
}
