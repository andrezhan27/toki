"use client";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { foodPhotos } from "@/lib/restaurant-info";
import { useLanguage } from "./LanguageProvider";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

const autoplayDurationMs = foodPhotos.length * 12_667;
const momentumDecayMs = 160;
const velocitySmoothingMs = 32;
const maxReleaseVelocity = 2.6; // Pixels per millisecond.

export default function MenuCarousel() {
  const { language, t } = useLanguage();
  const track = useRef<HTMLDivElement>(null);
  const [loadImages, setLoadImages] = useState(false);
  const offset = useRef(0);
  const loopWidth = useRef(0);
  const drag = useRef<{ id: number; x: number; time: number; velocity: number } | null>(null);
  const momentum = useRef(0);
  const animationActive = useRef(false);

  const paint = useCallback(() => {
    if (!track.current || !loopWidth.current) return;
    // Both identical groups share a boundary, so wrapping never changes the view.
    offset.current = ((offset.current % loopWidth.current) + loopWidth.current) % loopWidth.current;
    track.current.style.transform = `translate3d(${-offset.current}px, 0, 0)`;
  }, []);

  useEffect(() => {
    const group = track.current?.firstElementChild;
    if (!group) return;
    const measure = () => {
      loopWidth.current = group.getBoundingClientRect().width;
      paint();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(group);
    measure();

    // Warm the strip shortly before it is visible, without fetching every dish
    // while the visitor is still looking at the hero.
    const slider = track.current!.parentElement!;
    const loadingObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setLoadImages(true);
        loadingObserver.disconnect();
      }
    }, { rootMargin: "600px 0px" });
    loadingObserver.observe(slider);

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    let frame = 0;
    let previousTime: number | null = null;
    const advance = (time: number) => {
      const elapsed = previousTime === null ? 0 : Math.min(time - previousTime, 64);
      previousTime = time;
      if (!drag.current) {
        offset.current += (loopWidth.current / autoplayDurationMs) * elapsed;
        if (momentum.current) {
          // Blend directly from the release velocity into the regular carousel speed.
          const decay = Math.exp(-elapsed / momentumDecayMs);
          offset.current += momentum.current * momentumDecayMs * (1 - decay);
          momentum.current *= decay;
          if (Math.abs(momentum.current) < 0.005) momentum.current = 0;
        }
        paint();
      }
      frame = requestAnimationFrame(advance);
    };
    const syncAnimation = () => {
      animationActive.current = inView && !document.hidden && !motionPreference.matches;
      if (animationActive.current) {
        if (!frame) frame = requestAnimationFrame(advance);
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        previousTime = null;
        momentum.current = 0;
      }
    };
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncAnimation();
    });
    visibilityObserver.observe(slider);
    document.addEventListener("visibilitychange", syncAnimation);
    motionPreference.addEventListener("change", syncAnimation);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      loadingObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", syncAnimation);
      motionPreference.removeEventListener("change", syncAnimation);
    };
  }, [paint]);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current || !event.isPrimary || event.button !== 0) return;
    momentum.current = 0;
    drag.current = { id: event.pointerId, x: event.clientX, time: event.timeStamp, velocity: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = "true";
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (gesture?.id !== event.pointerId) return;
    const distance = gesture.x - event.clientX;
    const elapsed = Math.max(1, event.timeStamp - gesture.time);
    const weight = 1 - Math.exp(-elapsed / velocitySmoothingMs);
    gesture.velocity += (distance / elapsed - gesture.velocity) * weight;
    gesture.x = event.clientX;
    gesture.time = event.timeStamp;
    offset.current += distance;
    paint();
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (gesture?.id !== event.pointerId) return;
    if (event.type === "pointerup") {
      if (event.clientX !== gesture.x) moveDrag(event);
      if (animationActive.current) {
        // A pause before release should feel like letting go of a stopped track.
        const idle = Math.max(0, event.timeStamp - gesture.time);
        const velocity = gesture.velocity * Math.exp(-idle / velocitySmoothingMs);
        if (Math.abs(velocity) >= 0.05) {
          const releaseVelocity = Math.max(-maxReleaseVelocity, Math.min(maxReleaseVelocity, velocity));
          momentum.current = releaseVelocity - loopWidth.current / autoplayDurationMs;
        }
      }
    }
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    momentum.current = 0;
    offset.current += event.key === "ArrowRight" ? 160 : -160;
    paint();
  }
  return (
    <section className="menu-section" id="menu">
      <div className="section-shell">
        <div className="menu-heading">
          <Reveal><SectionHeading number="02" title={t.menuTitle} /></Reveal>
          <Reveal delay={0.1} className="menu-description">
            <p className="section-copy">{t.menuBody}</p>
            <div className="menu-links">
              <Link className="text-link" href="/menu">
                {t.fullMenu}<ArrowUpRight size={17} />
              </Link>
              <a className="text-link" href="#pricing">{t.pricing}</a>
              <Link className="button button--dark" href="/takeaway">
                {t.viewTakeawayMenu}<ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
        <div
          className="menu-slider"
          role="region"
          aria-roledescription="carousel"
          aria-label={language === "pt" ? "Destaques do menu. Arraste ou use as teclas de seta para explorar." : "Menu highlights. Drag or use the arrow keys to explore."}
          tabIndex={0}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
          onKeyDown={onKeyDown}
        >
          <div className="menu-track" ref={track}>
            {[0, 1].map((copy) => (
              <div className="menu-slide-group" key={copy} aria-hidden={copy === 1 ? true : undefined}>
                {foodPhotos.map((photo) => (
                  <article className="dish-card" key={photo.src}>
                    <div className="dish-image">
                      <Image
                        src={photo.src}
                        alt={copy === 1 ? "" : language === "pt" ? photo.altPt : photo.altEn}
                        fill
                        loading={loadImages ? "eager" : "lazy"}
                        draggable={false}
                        sizes="(max-width: 600px) 80vw, (max-width: 838px) 260px, (max-width: 1419px) 31vw, 440px"
                      />
                    </div>
                    <div className="dish-overlay">
                      <p>{language === "pt" ? photo.detailPt : photo.detailEn}</p>
                      <h3>{language === "pt" ? photo.pt : photo.en}</h3>
                    </div>
                  </article>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
