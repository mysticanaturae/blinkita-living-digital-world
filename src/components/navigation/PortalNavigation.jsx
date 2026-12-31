import { Link } from "react-router-dom";
import { portals } from "../../core/data/portals";
import { t } from "../../core/i18n/LanguageSystem";
import "./PortalNavigation.css";

export default function PortalNavigation() {
  const sortedPortals = [...portals].sort((a, b) => a.order - b.order);

  return (
    <nav className="portal-navigation" aria-label="BLINKITA spaces">
      <details className="portal-navigation-disclosure">
        <summary>
          <span className="portal-navigation-heading">
            <strong>EXPLORE BLINKITA</strong>
            <small>Move between the living spaces of your ecosystem.</small>
          </span>
          <span className="portal-navigation-toggle" aria-hidden="true">+</span>
        </summary>
        <div className="portal-navigation-links">
          {sortedPortals.map((portal) => (
            <Link key={portal.id} to={portal.path}>
              {t("portal.pages." + portal.id + ".title") || portal.title}
              <span aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      </details>
    </nav>
  );
}
