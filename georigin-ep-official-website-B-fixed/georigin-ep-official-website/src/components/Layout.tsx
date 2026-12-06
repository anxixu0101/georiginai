import { useEffect } from "react";
import type { ReactNode } from "react";
import { useLocation } from "react-router";
import Lenis from "lenis";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { setLenisInstance } from "@/lib/lenis";
import "@/styles/landing.css";

/** The handoff homepage owns its layout; other pages retain the shared chrome. */
export default function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isHome = pathname === "/";

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | null = null;
    let raf = 0;
    const loop = (time: number) => {
      lenis?.raf(time);
      raf = requestAnimationFrame(loop);
    };
    const configure = () => {
      cancelAnimationFrame(raf);
      lenis?.destroy();
      lenis = isHome || media.matches ? null : new Lenis({ lerp: 0.09 });
      setLenisInstance(lenis);
      if (lenis) raf = requestAnimationFrame(loop);
    };
    configure();
    media.addEventListener("change", configure);
    return () => {
      media.removeEventListener("change", configure);
      cancelAnimationFrame(raf);
      lenis?.destroy();
      setLenisInstance(null);
    };
  }, [isHome]);

  // Reset scroll on route change (hash scrolling is handled by pages).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (isHome) return <>{children}</>;

  return (
    <div className="min-h-[100dvh] bg-ep-base text-ep-ink">
      <Navbar />
      <main id="main-content" className="pt-[60px]">
        {children}
      </main>
      <Footer />
    </div>
  );
}
