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
            <Sunrise aria-hidden="true" size={23} /> Small groups &amp; private classes
          </div>
          <h1 id="studio-heading">
            Live online yoga.
            <br />
            <em>A teacher with you.</em>
          </h1>
          <p>
            Practise at home in a group of up to eight or one-to-one. Your teacher guides each pose
            and adjusts the pace as you move.
          </p>
          <div className="yj-actions">
            <Link
              to="/online-yoga-classes"
              hash="schedule"
              data-cta-location="home_hero_group_trial"
              className="btn-gold"
            >
              Try a free group class <ArrowRight size={17} />
            </Link>
            <Link
              to="/private-online-yoga"
              hash="private-enquiry"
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
          <div className="yj-stage">
            <div className="yj-screen">
              <img fetchPriority="high" width="960" height="600" alt="" src="/morning.svg" />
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
