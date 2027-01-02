import { Dawn } from "./Dawn";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Sunrise, Video, UsersRound, MessageCircle } from "lucide-react";
import { waHref } from "@/lib/wa";
import type { PointerEvent } from "react";

function tilt(event: PointerEvent<HTMLDivElement>) {
  if (
    event.pointerType !== "mouse" ||
    !window.matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)").matches
  )
    return;
  const box = event.currentTarget.getBoundingClientRect();
  const style = event.currentTarget.style;
  style.setProperty("--turn", ((event.clientX - box.left) / box.width) * 12 - 6 + "deg");
  style.setProperty("--lift", 4 - ((event.clientY - box.top) / box.height) * 8 + "deg");
}

export function Hero() {
  return (
    <section className="yj-studio" aria-labelledby="studio-heading">
      <div className="yj-layout">
        <div className="yj-intro">
          <div className="yj-eyebrow">
            <Sunrise aria-hidden="true" size={23} /> Private &amp; small group classes
          </div>
          <h1 id="studio-heading">
            Live online yoga.
            <br />
            <em>Guided at home.</em>
          </h1>
          <p>
            Choose a private lesson, practise with your partner or family, or join a group of up to
            eight. Your teacher can suggest adjustments as you move.
          </p>
          <div className="yj-actions">
            <Link
              to="/online-yoga-classes"
              hash="schedule"
              hashScrollIntoView={{ behavior: "instant", block: "start" }}
              data-cta-location="home_hero_group_trial"
              className="btn-gold"
            >
              Try a free group class <ArrowRight size={17} />
            </Link>
            <Link
              to="/private-online-yoga"
              hash="private-enquiry"
              hashScrollIntoView={{ behavior: "instant", block: "start" }}
              data-cta-location="home_hero_private_demo"
              className="btn-ghost-gold"
            >
              Free private demo
            </Link>
          </div>
          <div className="yj-utility">
            <a href="#online-formats" data-cta-location="home_hero_online_formats">
              Compare all formats
            </a>
            <a href={waHref("general")} target="_blank" rel="noreferrer">
              <MessageCircle size={15} /> Ask on WhatsApp
            </a>
          </div>
        </div>
        <div
          className="yj-scene"
          aria-hidden="true"
          onPointerMove={tilt}
          onPointerLeave={(e) => {
            e.currentTarget.style.removeProperty("--turn");
            e.currentTarget.style.removeProperty("--lift");
          }}
        >
          <div className="yj-orbit" />
          <svg className="yj-contour" viewBox="0 0 840 420" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                fill="none"
                stroke="currentColor"
                strokeWidth=".95"
                opacity={0.7 - i * 0.04}
                d={
                  "M0 " +
                  (288 + i * 9) +
                  " C165 " +
                  (398 + i * 5) +
                  " 311 " +
                  (390 - i * 3) +
                  " 510 " +
                  (297 + i * 6) +
                  " S745 " +
                  (164 + i * 10) +
                  " 865 " +
                  (205 + i * 6)
                }
              />
            ))}
          </svg>
          <div className="yj-stage">
            <div className="yj-screen">
              <Dawn />
              <div className="yj-live">
                <Video size={16} /> Live online
              </div>
            </div>
            <div className="yj-deck" />
            <div className="yj-seats">
              <UsersRound aria-hidden="true" size={22} />
              <div>
                Small groups<small>Up to 8 students</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
