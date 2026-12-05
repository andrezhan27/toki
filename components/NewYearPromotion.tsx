"use client";

import { ArrowRight, X } from "lucide-react";
import { getImageProps } from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import imageLoader from "@/lib/image-loader";
import { useLanguage } from "./LanguageProvider";

const campaignEnd = Date.parse("2027-01-01T01:00:00+00:00"); // Europe/Lisbon in January
const visitKey = "toki:new-year-2027:opened";
const posters = [
  "/images/new-year/poster-1.webp",
  "/images/new-year/poster-2.webp",
  "/images/new-year/poster-3.webp",
];

const copy = {
  pt: {
    title: "Passagem de Ano no TOKI",
    view: "Ver programa",
    close: "Fechar programa de Passagem de Ano",
    tabList: "Cartazes de Passagem de Ano",
    tabs: ["Evento", "Preços", "Menu e sorteios"],
    descriptions: [
      "O Grande Final, Passagem de Ano 2026–2027. Sushi, bebidas e música a 31 de dezembro, das 20h até à 1h da manhã. Reservas no site ou pelo WhatsApp +351 913 421 449.",
      "31 de dezembro com sorteios e fogo de artifício. 65 € por pessoa para reservas até 24 de dezembro. 75 € por pessoa para reservas depois de 24 de dezembro. Taxa de reserva de 20 € por pessoa.",
      "Rodízio de sushi e quentes, pratos especiais, bebidas incluídas (refrigerantes, água, vinho, sangria e cerveja) e buffet de sobremesas. Sorteios de um iPhone 18 Pro e outros prémios. Em caso de dúvida sobre as condições da oferta, prevalece a decisão da gerência.",
    ],
  },
  en: {
    title: "New Year’s Eve at TOKI",
    view: "See event details",
    close: "Close New Year’s Eve details",
    tabList: "New Year’s Eve posters",
    tabs: ["Event", "Prices", "Menu and prizes"],
    descriptions: [
      "The Grand Finale, New Year’s Eve 2026–2027. Sushi, drinks and music on 31 December from 8 p.m. to 1 a.m. Book on the website or via WhatsApp at +351 913 421 449.",
      "31 December with prize draws and fireworks. €65 per person for bookings through 24 December. €75 per person for bookings after 24 December. €20 booking fee per person.",
      "All-you-can-eat sushi and hot dishes, specials, drinks (soft drinks, water, wine, sangria and beer) and a dessert buffet. Prize draws include an iPhone 18 Pro and other prizes. Management has the final say on the offer terms.",
    ],
  },
};

function campaignIsActive() {
  return Date.now() < campaignEnd;
}

function subscribeToCampaign(onChange: () => void) {
  let timeout: number | undefined;
  function checkDeadline() {
    window.clearTimeout(timeout);
    const remaining = campaignEnd - Date.now();
    if (remaining <= 0) {
      onChange();
      return;
    }
    // Longer delays exceed the browser timer's signed 32-bit limit.
    timeout = window.setTimeout(checkDeadline, Math.min(remaining, 2_147_483_647));
  }
  checkDeadline();
  window.addEventListener("pageshow", checkDeadline);
  document.addEventListener("visibilitychange", checkDeadline);
  return () => {
    window.clearTimeout(timeout);
    window.removeEventListener("pageshow", checkDeadline);
    document.removeEventListener("visibilitychange", checkDeadline);
  };
}

function hitBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const { top, right, bottom, left } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}

function PromotionPoster({ src, description, selected, onSettled }: {
  src: string;
  description: string;
  selected: boolean;
  onSettled?: () => void;
}) {
  const [ready, setReady] = useState(false);
  const sizes = "(max-width: 550px) calc(100vw - 50px), 510px";
  // Keep the phone artwork close to 2x its display width, even on 3x screens.
  const phoneSources = [384, 640].map((width) => `${imageLoader({ src, width })} ${width}w`).join(", ");
  const { props } = getImageProps({
    src,
    alt: description,
    width: 1080,
    height: 1440,
    sizes,
    loading: "eager",
    fetchPriority: selected ? "auto" : "low",
  });

  return (
    <>
      {!ready && <p className="new-year-poster-copy">{description}</p>}
      <picture>
        <source media="(max-width: 550px)" sizes={sizes} srcSet={phoneSources} />
        <img
          {...props}
          alt={description}
          className={ready ? undefined : "new-year-poster-pending"}
          onLoad={async ({ currentTarget: image }) => {
            onSettled?.();
            await image.decode().catch(() => undefined);
            setReady(image.naturalWidth > 0);
          }}
          onError={onSettled}
        />
      </picture>
    </>
  );
}

export default function NewYearPromotion() {
  const { language, t } = useLanguage();
  const text = copy[language];
  const active = useSyncExternalStore(subscribeToCampaign, campaignIsActive, () => false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const shownThisVisit = useRef(false);
  const pressedBackdrop = useRef(false);
  const [selected, setSelected] = useState(0);
  const [prepareCover, setPrepareCover] = useState(false);
  const [prepareAll, setPrepareAll] = useState(false);

  const openPromotion = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open || !campaignIsActive()) return;
    setSelected(0);
    setPrepareCover(true);
    dialog.showModal();
    shownThisVisit.current = true;
    try {
      sessionStorage.setItem(visitKey, "1");
    } catch {
      // The ref still tracks this visit while the layout stays mounted.
    }
  }, []);

  function closePromotion() {
    const dialog = dialogRef.current;
    if (!dialog?.open || dialog.hasAttribute("data-closing")) return;

    dialog.setAttribute("data-closing", "");
    const exit = dialog.getAnimations().find((animation) =>
      animation instanceof CSSAnimation && animation.animationName === "new-year-dialog-exit",
    );

    const finish = () => {
      dialog.close();
      dialog.removeAttribute("data-closing");
    };

    // Keep the dialog modal until the fade finishes or is canceled.
    if (exit) void exit.finished.then(finish, finish);
    else finish();
  }

  useEffect(() => {
    if (!active) return;
    try {
      if (sessionStorage.getItem(visitKey)) shownThisVisit.current = true;
    } catch {
      // Session storage can be disabled by browser settings.
    }
    if (shownThisVisit.current) return;

    const warmCover = window.requestAnimationFrame(() => setPrepareCover(true));
    const timer = window.setTimeout(() => {
      if (!shownThisVisit.current) openPromotion();
    }, Math.max(0, 1000 - performance.now()));
    return () => {
      window.cancelAnimationFrame(warmCover);
      window.clearTimeout(timer);
    };
  }, [active, openPromotion]);

  function selectPoster(index: number) {
    setSelected(index);
    if (index !== 0) setPrepareAll(true);
  }

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = posters.length;
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = (index + count - 1) % count; break;
      case "ArrowRight": next = (index + 1) % count; break;
      case "Home": next = 0; break;
      case "End": next = count - 1; break;
      default: return;
    }
    event.preventDefault();
    selectPoster(next);
    tabRefs.current[next]?.focus();
  }

  if (!active) return null;

  return (
    <>
      <button
        className="new-year-banner"
        type="button"
        aria-haspopup="dialog"
        aria-controls="new-year-dialog"
        onClick={openPromotion}
      >
        <strong>{text.title}</strong>
        <span>{text.view} <ArrowRight size={14} aria-hidden="true" /></span>
      </button>

      <dialog
        id="new-year-dialog"
        className="new-year-dialog"
        ref={dialogRef}
        aria-labelledby="new-year-title"
        onPointerDown={(event) => {
          pressedBackdrop.current = event.isPrimary && event.button === 0 && hitBackdrop(event);
        }}
        onPointerCancel={() => { pressedBackdrop.current = false; }}
        onClick={(event) => {
          if (pressedBackdrop.current && hitBackdrop(event)) closePromotion();
          pressedBackdrop.current = false;
        }}
        onCancel={(event) => {
          event.preventDefault();
          closePromotion();
        }}
      >
        <div className="new-year-heading">
          <h2 id="new-year-title">{text.title}</h2>
          <button type="button" className="new-year-close" aria-label={text.close} onClick={closePromotion}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="new-year-tabs" role="tablist" aria-label={text.tabList}>
          {text.tabs.map((label, index) => (
            <button
              key={index}
              id={`new-year-tab-${index}`}
              ref={(tab) => { tabRefs.current[index] = tab; }}
              type="button"
              role="tab"
              aria-selected={selected === index}
              aria-controls={`new-year-panel-${index}`}
              tabIndex={selected === index ? 0 : -1}
              onClick={() => selectPoster(index)}
              onKeyDown={(event) => handleTabKey(event, index)}
            >
              {label}
            </button>
          ))}
        </div>

        {posters.map((src, index) => (
          <div
            key={src}
            id={`new-year-panel-${index}`}
            className="new-year-panel"
            role="tabpanel"
            aria-labelledby={`new-year-tab-${index}`}
            hidden={selected !== index}
            tabIndex={0}
          >
            {prepareCover && (index === 0 || prepareAll) && (
              <PromotionPoster
                src={src}
                description={text.descriptions[index]}
                selected={selected === index}
                onSettled={index === 0 ? () => setPrepareAll(true) : undefined}
              />
            )}
          </div>
        ))}

        <Link className="button button--dark new-year-reserve" href="/reservation" onClick={closePromotion}>
          {t.reserveTable}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </dialog>
    </>
  );
}
