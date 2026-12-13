import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { getLenis } from "@/lib/lenis";

/* ------------------------------------------------------------------ */
/* Custom 20x20 inline SVG nav icons — static at rest, animate on     */
/* hover/focus (CSS gates in index.css).                              */
/* ------------------------------------------------------------------ */

function JoystickIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 16.5a6 3 0 0 1 12 0"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <g className="ep-icon-joystick-stick">
        <line
          x1="10"
          y1="16"
          x2="10"
          y2="8.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
      <circle
        className="ep-icon-joystick-ball"
        cx="10"
        cy="6.5"
        r="2.75"
        fill="#FFD21F"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function RadarIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.5" />
      <g className="ep-icon-radar-sweep">
        <path
          d="M10 10 L10 2.2 A7.8 7.8 0 0 1 15.5 4.6 Z"
          fill="#FFD21F"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>
      <circle
        className="ep-icon-radar-blip-a"
        cx="7"
        cy="12"
        r="1.3"
        fill="currentColor"
      />
      <circle
        className="ep-icon-radar-blip-b"
        cx="13"
        cy="12.5"
        r="1.3"
        fill="currentColor"
      />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2.5"
        y="4"
        width="10.5"
        height="12"
        rx="2"
        fill="var(--ep-nav-icon-surface, #fff)"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <line
        className="ep-icon-note-line"
        x1="5"
        y1="8.5"
        x2="10.5"
        y2="8.5"
        stroke="#FFD21F"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="5"
        y1="12"
        x2="9"
        y2="12"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <g className="ep-icon-pencil">
        <path
          d="M12.5 15.5 L16.5 8.5 L18.2 9.8 L14.2 16.8 L11.9 17.6 Z"
          fill="#FFD21F"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const menuRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const previousLocationKey = useRef(location.key);

  // Closing also covers navigation triggered outside this component.
  useEffect(() => {
    if (previousLocationKey.current === location.key) return;
    previousLocationKey.current = location.key;
    const frame = window.requestAnimationFrame(() => setOpen(false));
    return () => window.cancelAnimationFrame(frame);
  }, [location.key]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 960px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const lenis = getLenis();
    const wasStopped = lenis?.isStopped ?? false;
    document.body.style.overflow = "hidden";
    lenis?.stop();

    const links = () =>
      Array.from(
        menuRef.current?.querySelectorAll<HTMLAnchorElement>("a[href]") ?? []
      );
    const focusFirst = () => links()[0]?.focus();
    const frame = window.requestAnimationFrame(focusFirst);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const availableControls: Array<HTMLElement | null> = [
        toggleRef.current,
        ...links(),
      ];
      const controls = availableControls.filter(
        (item): item is HTMLElement => item !== null
      );
      const first = controls[0];
      const last = controls[controls.length - 1];
      const active = document.activeElement;
      if (
        event.shiftKey &&
        (active === first || !controls.includes(active as HTMLElement))
      ) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (active === last || !controls.includes(active as HTMLElement))
      ) {
        event.preventDefault();
        first?.focus();
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        target !== toggleRef.current &&
        !menuRef.current?.contains(target)
      ) {
        focusFirst();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
      document.body.style.overflow = previousOverflow;
      if (!wasStopped) lenis?.start();
      if (previousFocus?.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, [open]);

  const closeMenu = () => setOpen(false);
  const navLinks = (
    <>
      <a href="/" onClick={closeMenu} className="ep-nav-item ep-nav-link">
        <JoystickIcon />
        <span>Console</span>
      </a>
      <Link to="/games" onClick={closeMenu} className="ep-nav-item ep-nav-link">
        <RadarIcon />
        <span>Play</span>
      </Link>
      <Link to="/devlog" onClick={closeMenu} className="ep-nav-item ep-nav-link">
        <PencilIcon />
        <span>Devlog</span>
      </Link>
      <a href="/#signup" onClick={closeMenu} className="ep-nav-update">
        Launch updates ↗
      </a>
    </>
  );

  return (
    <>
      <header className="ep-navbar">
        <div className="ep-nav-inner">
          <a
            href="/"
            className="ep-wordmark"
            aria-label="Easing-Point home"
            onClick={closeMenu}
          >
            <span className="ep-wordmark-dot" aria-hidden="true" />
            <span>Easing-Point</span>
          </a>

          <nav className="ep-nav-links" aria-label="Primary navigation">
            {navLinks}
          </nav>

          <button
            ref={toggleRef}
            type="button"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen(value => !value)}
            className="ep-menu-toggle"
          >
            <span
              aria-hidden="true"
              style={{
                background: "currentColor",
                transform: open ? "rotate(45deg)" : "translateY(-4px)",
              }}
            />
            <span
              aria-hidden="true"
              style={{
                background: "currentColor",
                transform: open ? "rotate(-45deg)" : "translateY(4px)",
              }}
            />
          </button>
        </div>
      </header>

      {open && (
        <nav
          ref={menuRef}
          id={menuId}
          className="ep-nav-overlay"
          aria-label="Mobile navigation"
        >
          <div className="ep-mobile-links">{navLinks}</div>
        </nav>
      )}
    </>
  );
}
