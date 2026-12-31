import { NavLink } from "react-router-dom";
import "./PortalNavigation.css";

// Current BLINKITA destinations. The legacy nine-step portal journey remains
// part of World Builder and is intentionally not used as global navigation.
const spaces = [
  ["BLINKITA METHOD™", "/world/method"],
  ["BLINKITA OS™", "/world/os"],
  ["BLINKITA AI™", "/world/ai"],
  ["CREATOR SPACE™", "/world/creator"],
  ["WORLD BUILDER™", "/world/world-builder"],
  ["BLINKITA ACADEMY™", "/world/academy"],
  ["BLINKITA STUDIO™", "/world/studio"],
  ["LIVING WORLDS™", "/world/living-worlds"],
  ["LIVING MEMORY™", "/world/living-memory"],
  ["MARKET™", "/world/market"],
  ["TIMELINE™", "/world/timeline"],
  ["LIBRARY™", "/world/library"],
  ["COMMUNITY™", "/world/community"],
  ["BLINKITA ECOSYSTEM™", "/world/ecosystem"]
];

export default function PortalNavigation() {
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
          {spaces.map(([title, route]) => (
            <NavLink
              key={route}
              to={route}
              className={({ isActive }) => isActive ? "is-active" : undefined}
            >
              {title}
              <span aria-hidden="true">↗</span>
            </NavLink>
          ))}
        </div>
      </details>
    </nav>
  );
}
