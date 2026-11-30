import { ArrowUpRight, Asterisk, Orbit, Target } from 'lucide-react';

export function HeroVisual() {
  return (
    <div
      className="hero-visual"
      role="img"
      aria-label="Illustration of four connected marketing disciplines around the Nexus Lab mark"
    >
      <div className="hero-visual__grid" />
      <div className="hero-orbit hero-orbit--outer" />
      <div className="hero-orbit hero-orbit--middle" />
      <div className="hero-orbit hero-orbit--inner" />
      <div className="hero-visual__core">
        <img src="/assets/nexus-lab-icon-offwhite.svg" alt="" />
        <span>
          ONE CONNECTED
          <br />
          GROWTH SYSTEM
        </span>
      </div>
      <div className="orbit-node orbit-node--one">
        <Target size={19} />
        <span>STRATEGY</span>
      </div>
      <div className="orbit-node orbit-node--two">
        <Asterisk size={22} />
        <span>CREATIVE</span>
      </div>
      <div className="orbit-node orbit-node--three">
        <Orbit size={19} />
        <span>PERFORMANCE</span>
      </div>
      <div className="orbit-node orbit-node--four">
        <ArrowUpRight size={19} />
        <span>DIGITAL</span>
      </div>
      <div className="hero-visual__corner hero-visual__corner--top">NL / 001</div>
      <div className="hero-visual__corner hero-visual__corner--bottom">STRATEGY IN MOTION</div>
      <div className="hero-visual__spark" aria-hidden="true">
        ✳
      </div>
    </div>
  );
}
