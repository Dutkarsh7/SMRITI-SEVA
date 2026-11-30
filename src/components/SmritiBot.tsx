import React from 'react';
import { BotPose, BotState } from '../types';

interface Props {
  state?: BotState;
  pose?: BotPose;
  mini?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

export const SmritiBot: React.FC<Props> = ({
  state = 'idle',
  pose = 'idle',
  mini = false,
  onClick,
  ariaLabel = 'Smriti companion',
}) => {
  return (
    <div
      className={`bot ${mini ? 'mini' : ''} ${onClick ? 'cursor-pointer select-none' : ''}`}
      data-state={state}
      data-pose={pose}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      aria-label={ariaLabel}
    >
      <svg viewBox="0 0 240 270" role="img" aria-label={ariaLabel}>
        <g className="rings" fill="none" stroke="#9bbd62" strokeWidth="3">
          <circle cx="120" cy="108" r="96" />
          <circle cx="120" cy="108" r="108" />
        </g>
        <ellipse cx="120" cy="258" rx="84" ry="8" fill="#000" opacity=".12" />
        <g className="base">
          <path d="M36 226q0-22 84-22t84 22v14q0 20-84 20t-84-20z" fill="#f3e3c8" />
          <path d="M36 238q10 20 84 20t84-20v4q0 20-84 20t-84-20z" fill="#8a9e5c" />
          <path d="M44 222q40 12 66 12l10 8 10-8q26 0 66-12" fill="none" stroke="#8a9e5c" strokeWidth="3" />
          <g fill="#b89f78">
            <circle cx="108" cy="214" r="2" />
            <circle cx="116" cy="216" r="2" />
            <circle cx="124" cy="216" r="2" />
            <circle cx="132" cy="214" r="2" />
          </g>
          <circle className="light" cx="120" cy="240" r="3" fill="#ffd36b" />
        </g>
        <g className="body">
          <path d="M82 160q38-14 76 0l9 45q-2 15-47 15t-47-15z" fill="#f6e7ce" />
          <ellipse cx="73" cy="183" rx="14" ry="29" transform="rotate(14 73 183)" fill="#94a866" />
          <ellipse cx="167" cy="183" rx="14" ry="29" transform="rotate(-14 167 183)" fill="#94a866" />
          <g fill="#8a9e5c">
            <path d="M119 202v-24h2v24z" />
            <path d="M120 184q-13-1-13-12 13 0 13 12zM120 184q13-1 13-12-13 0-13 12zM120 177q-8-8 0-17 8 9 0 17z" />
          </g>
          <circle cx="120" cy="210" r="3" fill="#cdb894" />
        </g>
        <g className="head">
          <g className="sprout">
            <path d="M118 48V30h4v18z" fill="#718a3e" />
            <path d="M119 33C102 40 82 30 79 12c22-8 39 3 40 21z" fill="#8fa956" />
            <path d="M121 33c17 7 37-3 40-21-22-8-39 3-40 21z" fill="#a2bc68" />
          </g>
          <rect x="52" y="46" width="136" height="112" rx="50" fill="#f8ead2" />
          <rect x="40" y="82" width="24" height="46" rx="12" fill="#8ca05e" />
          <rect x="176" y="82" width="24" height="46" rx="12" fill="#8ca05e" />
          <rect x="68" y="68" width="104" height="72" rx="32" fill="#121310" />
          <g className="eyes eyes-happy" fill="none" stroke="#a9f27a" strokeWidth="6" strokeLinecap="round">
            <path d="M86 108q11-18 22 0" />
            <path d="M132 108q11-18 22 0" />
          </g>
          <g className="eyes eyes-open" fill="#a9f27a">
            <ellipse cx="97" cy="100" rx="8" ry="12" />
            <ellipse cx="143" cy="100" rx="8" ry="12" />
          </g>
          <g className="eyes eyes-think" fill="#a9f27a">
            <circle cx="103" cy="92" r="7" />
            <circle cx="149" cy="92" r="7" />
          </g>
          <g className="eyes eyes-closed" stroke="#6f8f5c" strokeWidth="5" strokeLinecap="round">
            <path d="M87 102h20M133 102h20" />
          </g>
          <ellipse className="mouth" cx="120" cy="122" rx="9" ry="6" fill="#a9f27a" />
          <g className="dots" fill="#a9f27a">
            <circle cx="106" cy="124" r="3" />
            <circle cx="120" cy="124" r="3" />
            <circle cx="134" cy="124" r="3" />
          </g>
          <g fill="#d98c6a" opacity=".6">
            <ellipse cx="82" cy="120" rx="6" ry="3" />
            <ellipse cx="158" cy="120" rx="6" ry="3" />
          </g>
        </g>

        {/* Pose Props */}
        <g className="prop p-wave">
          <ellipse className="hand" cx="196" cy="160" rx="13" ry="30" fill="#94a866" transform="rotate(35 196 160)" />
        </g>
        <g className="prop p-call">
          <g className="handset" transform="rotate(18 194 112)">
            <rect x="180" y="82" width="28" height="60" rx="9" fill="#323d25" />
            <rect x="185" y="90" width="18" height="40" rx="3" fill="#d2cf9a" />
          </g>
          <g className="waves" fill="none" stroke="#b8892d" strokeWidth="4" strokeLinecap="round">
            <path d="M214 92q10 14 0 30" />
            <path d="M224 83q18 24 0 48" />
          </g>
        </g>
        <g className="prop p-medicine">
          <rect x="164" y="162" width="62" height="54" rx="12" fill="#fffbf3" stroke="#4f5b2a" strokeWidth="3" />
          <circle cx="195" cy="189" r="17" fill="#f3e3c8" stroke="#b8892d" strokeWidth="3" />
          <path d="M195 178v11l8 5" fill="none" stroke="#2a3018" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g className="prop p-walk">
          <ellipse className="foot left" cx="96" cy="254" rx="18" ry="10" fill="#4f5b2a" />
          <ellipse className="foot right" cx="144" cy="254" rx="18" ry="10" fill="#4f5b2a" />
          <path d="M206 150q14-4 14 10v62" fill="none" stroke="#8b6535" strokeWidth="6" strokeLinecap="round" />
        </g>
        <g className="prop p-home">
          <path d="M178 178l28-24 28 24v34h-56z" fill="#f3e3c8" stroke="#4f5b2a" strokeWidth="4" strokeLinejoin="round" />
          <rect x="199" y="188" width="14" height="24" fill="#b8892d" />
          <g transform="translate(-24 4)">
            <g className="pin">
              <path d="M32 92c0-26 34-26 34 0 0 14-17 30-17 30S32 106 32 92z" fill="#c4553f" />
              <circle cx="49" cy="91" r="6" fill="#fff" />
            </g>
          </g>
        </g>
        <g className="prop p-game">
          <g className="cardfloat">
            <rect x="14" y="146" width="34" height="46" rx="6" fill="#fffbf3" stroke="#b8892d" strokeWidth="3" transform="rotate(-14 31 169)" />
            <circle cx="31" cy="169" r="8" fill="#b8892d" />
          </g>
          <g className="cardfloat late">
            <rect x="192" y="146" width="34" height="46" rx="6" fill="#fffbf3" stroke="#4f5b2a" strokeWidth="3" transform="rotate(14 209 169)" />
            <path d="M209 159l9 18h-18z" fill="#4f5b2a" />
          </g>
        </g>
        <g className="prop p-happy" fill="#e8b54a">
          <path className="spark" d="M30 60l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" />
          <path className="spark late" d="M214 40l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" />
          <path className="spark" d="M222 180l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" />
          <circle cx="196" cy="196" r="22" fill="#71903e" />
          <path d="M185 196l8 9 15-17" fill="none" stroke="#fffbf3" strokeWidth="6" strokeLinecap="round" />
        </g>
        <path className="heart" d="M205 55c-9-7-15-12-15-19 0-8 10-11 15-3 5-8 15-5 15 3 0 7-6 12-15 19z" fill="#d97a5e" />
        <g className="prop p-heart">
          <path className="pulse" d="M120 232c-24-16-38-28-38-46 0-20 28-24 38-5 10-19 38-15 38 5 0 18-14 30-38 46z" fill="#94a866" stroke="#f8ead2" strokeWidth="4" />
        </g>
        <g className="prop p-reassure">
          <circle cx="120" cy="192" r="40" fill="#ffd36b" opacity=".28" />
          <path className="pulse" d="M120 214c-15-10-24-18-24-29 0-13 18-15 24-3 6-12 24-10 24 3 0 11-9 19-24 29z" fill="#d97a5e" />
        </g>
        <g className="prop p-listening">
          <rect x="196" y="96" width="20" height="34" rx="10" fill="#4f5b2a" />
          <path d="M190 118q0 22 16 22t16-22M206 140v12" fill="none" stroke="#4f5b2a" strokeWidth="4" strokeLinecap="round" />
        </g>
        <g className="prop p-speaking" fill="none" stroke="#9bbd62" strokeWidth="5" strokeLinecap="round">
          <g className="waves">
            <path d="M200 108q9 14 0 30M213 99q18 23 0 48M40 108q-9 14 0 30M27 99q-18 23 0 48" />
          </g>
        </g>
        <g className="prop p-memory">
          <rect x="156" y="170" width="68" height="50" rx="10" fill="#fffbf3" stroke="#b8892d" strokeWidth="3" />
          <circle cx="175" cy="188" r="7" fill="#8fa956" />
          <circle cx="195" cy="188" r="7" fill="#b8892d" />
          <path d="M164 210q11-18 22 0M186 210q10-16 22 0" fill="#d8c9a8" />
          <path d="M214 170q-2-22 20-24 2 20-20 24z" fill="#8fa956" />
        </g>
        <g className="prop p-reminder">
          <rect x="162" y="164" width="62" height="58" rx="10" fill="#fffbf3" stroke="#4f5b2a" strokeWidth="3" />
          <path d="M164 180h58M176 156v16M210 156v16" stroke="#4f5b2a" strokeWidth="4" strokeLinecap="round" />
          <path d="M178 201l10 10 20-20" fill="none" stroke="#71903e" strokeWidth="6" strokeLinecap="round" />
          <circle cx="224" cy="164" r="8" fill="#e8b54a" />
        </g>
        <g className="prop p-photos">
          <rect x="78" y="174" width="84" height="62" rx="8" fill="#b8892d" />
          <rect x="85" y="181" width="70" height="48" rx="4" fill="#fffbf3" />
          <circle cx="106" cy="199" r="8" fill="#8a9e5c" />
          <circle cx="134" cy="199" r="8" fill="#4f5b2a" />
          <path d="M92 229q14-30 28 0M120 229q14-30 28 0" fill="#d8c9a8" />
        </g>
        <g className="prop p-sleep">
          <ellipse cx="120" cy="226" rx="92" ry="20" fill="#fffbf3" stroke="#d8c9a8" strokeWidth="3" />
          <g className="zzz" fill="none" stroke="#71903e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M190 74h16l-16 16h16M210 44h13l-13 13h13M226 20h10l-10 10h10" />
          </g>
          <path d="M28 226q-4-22 20-24 2 22-20 24z" fill="#8fa956" />
        </g>
        <g className="prop p-help">
          <path d="M120 158l40 14v24q-4 30-40 44-36-14-40-44v-24z" fill="#fffbf3" stroke="#4f5b2a" strokeWidth="4" />
          <path d="M120 208c-12-8-19-14-19-22 0-10 14-12 19-3 5-9 19-7 19 3 0 8-7 14-19 22z" fill="#8a9e5c" />
          <circle cx="196" cy="170" r="22" fill="#9b2c1f" />
          <path d="M188 160q-4 4 4 14t14 9l4-5-7-5-4 3q-5-3-7-8l3-3-3-8z" fill="#fff" />
        </g>
        <g className="prop p-paused" fill="#4f5b2a">
          <circle cx="196" cy="190" r="24" fill="#fffbf3" stroke="#4f5b2a" strokeWidth="3" />
          <rect x="186" y="178" width="7" height="24" rx="2" />
          <rect x="199" y="178" width="7" height="24" rx="2" />
        </g>
        <g className="prop p-error">
          <circle cx="196" cy="190" r="24" fill="#fffbf3" stroke="#b8892d" strokeWidth="3" />
          <path d="M208 190a12 12 0 11-5-10" fill="none" stroke="#b8892d" strokeWidth="5" strokeLinecap="round" />
          <path d="M200 170l8 11-13 2z" fill="#b8892d" />
        </g>
      </svg>
    </div>
  );
};
