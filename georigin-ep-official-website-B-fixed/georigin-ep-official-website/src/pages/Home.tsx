import { useEffect } from "react";
import { useLocation } from "react-router";
import SubscribeForm from "@/components/SubscribeForm";
import { scrollToAnchor } from "@/lib/lenis";
import { SOCIALS } from "@/lib/site";
import "@/styles/handoff-home.css";

export default function Home() {
  const { hash } = useLocation();

  // Deep links like /#console scroll to the section once mounted.
  useEffect(() => {
    if (!hash) return;
    const t = window.setTimeout(() => scrollToAnchor(hash), 400);
    return () => window.clearTimeout(t);
  }, [hash]);

  return (
    <div className="ep-handoff-home">
      <main id="main-content" className="ep-handoff-hero">
        <header className="ep-handoff-copy">
          <h1>Easing<span>-</span>Point</h1>
          <p>
            A pocket-sized handheld for original games. Meet Alto, the otter who
            lives on Creek Meadow Farm.
          </p>
        </header>

        <figure id="console" className="ep-handoff-handheld">
          <img
            src="/assets/ep-landing/ep/front-render.webp"
            width="1817"
            height="866"
            fetchPriority="high"
            alt="Blue Easing-Point handheld displaying Alto in his garden on Creek Meadow Farm"
          />
          <div className="ep-handoff-screen" aria-hidden="true">
            <img
              src="/assets/ep-landing/farm/farm-preview.webp"
              width="320"
              height="240"
              alt=""
            />
          </div>
        </figure>

        <section
          id="updates"
          className="ep-handoff-signup"
          aria-labelledby="launch-signup-label"
        >
          <h2 id="launch-signup-label">
            Subscribe for Kickstarter early-bird offers
          </h2>
          <SubscribeForm
            idPrefix="launch"
            buttonLabel="Notify me"
            appearance="handoff"
          />
        </section>
      </main>

      <footer id="contact" className="ep-handoff-footer">
        <div className="ep-handoff-footer-inner">
          <p>Made by GeOrigin</p>
          <nav aria-label="GeOrigin links">
            <a href={SOCIALS.discord}>Discord</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
