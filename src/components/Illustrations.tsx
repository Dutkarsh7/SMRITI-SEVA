import React from 'react';
import { FamiliarPerson, MemoryItem } from '../types';

export const SmritiLogoMark: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#FBE8DA" stroke="#E8C6B0" strokeWidth="2" />
    <path
      d="M32 48C32 48 18 39 18 26.5C18 21.5 22 18 26.5 18C29.3 18 31.2 19.6 32 21.3C32.8 19.6 34.7 18 37.5 18C42 18 46 21.5 46 26.5C46 39 32 48 32 48Z"
      fill="#C97A5B"
      fillOpacity="0.88"
    />
    <path
      d="M32 34C32 28 36.5 23 42 23C42 29 37.5 34 32 34Z"
      fill="#7D9B76"
    />
    <path
      d="M32 36C32 30 27.5 25 22 25C22 31 26.5 36 32 36Z"
      fill="#9DB896"
    />
    <circle cx="32" cy="20" r="3" fill="#FAF0D7" />
  </svg>
);

export const SmritiSaathiIllustration: React.FC<{
  status?: 'ready' | 'listening' | 'speaking' | 'muted';
  detached?: boolean;
  className?: string;
}> = ({ status = 'ready', detached = false, className = 'w-44 h-44' }) => {
  const glowColor =
    status === 'listening'
      ? '#7D9B76'
      : status === 'speaking'
      ? '#D4A34A'
      : status === 'muted'
      ? '#B7A79B'
      : '#C97A5B';

  return (
    <svg viewBox="0 0 220 220" fill="none" className={className} aria-label="Smriti Saathi warm plant-inspired companion">
      {/* Soft ambient halo */}
      <circle cx="110" cy="112" r="88" fill="#FAF0D7" fillOpacity="0.6" />
      <circle
        cx="110"
        cy="112"
        r="70"
        stroke={glowColor}
        strokeWidth="2.5"
        strokeDasharray="6 6"
        strokeOpacity="0.45"
      />

      {/* Wooden tabletop base */}
      <ellipse cx="110" cy="182" rx="64" ry="14" fill="#D8BEA9" />
      <ellipse cx="110" cy="177" rx="58" ry="11" fill="#E8D2BE" />

      {/* Ceramic sage pebble body */}
      <path
        d="M54 148C54 114 78 92 110 92C142 92 166 114 166 148C166 168 148 178 110 178C72 178 54 168 54 148Z"
        fill="#E9F0E6"
        stroke="#7D9B76"
        strokeWidth="2.5"
      />
      {/* Warm woven fabric band */}
      <path
        d="M57 148C72 156 148 156 163 148C162 164 145 174 110 174C75 174 58 164 57 148Z"
        fill="#FBE8DA"
        opacity="0.9"
      />

      {/* Gentle glowing light ring / smile */}
      <ellipse cx="110" cy="126" rx="22" ry="10" fill={glowColor} fillOpacity="0.22" />
      <path
        d="M95 127C100 134 120 134 125 127"
        stroke={glowColor}
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Sprout / Leaves on top (or detached indicator) */}
      {!detached ? (
        <g>
          <path d="M110 92V66" stroke="#5C7A56" strokeWidth="4.5" strokeLinecap="round" />
          <path
            d="M110 74C110 56 128 44 145 48C144 65 127 77 110 74Z"
            fill="#7D9B76"
          />
          <path
            d="M110 79C110 62 93 52 77 56C78 72 94 82 110 79Z"
            fill="#9BB994"
          />
          <circle cx="110" cy="60" r="5" fill="#D4A34A" />
        </g>
      ) : (
        <g>
          <rect x="92" y="76" width="36" height="16" rx="8" fill="#FAF0D7" stroke="#D4A34A" strokeWidth="2" />
          <text x="110" y="87" textAnchor="middle" fontSize="8" fill="#4A3B32" fontWeight="bold">
            CLIPPED
          </text>
        </g>
      )}
    </svg>
  );
};

export const PortableIdCardIllustration: React.FC<{ className?: string }> = ({ className = 'w-44 h-44' }) => (
  <svg viewBox="0 0 220 220" fill="none" className={className} aria-label="Portable Smriti ID-card companion">
    <circle cx="110" cy="110" r="88" fill="#FBE8DA" fillOpacity="0.55" />
    {/* Woven lanyard */}
    <path d="M84 22L104 68M136 22L116 68" stroke="#C97A5B" strokeWidth="6" strokeLinecap="round" />
    <rect x="99" y="64" width="22" height="12" rx="5" fill="#D4A34A" />
    {/* Warm ID card holder */}
    <rect x="64" y="74" width="92" height="120" rx="18" fill="#FFFDF9" stroke="#C97A5B" strokeWidth="3" />
    <rect x="74" y="84" width="72" height="44" rx="10" fill="#E9F0E6" />
    {/* Small attached pebble voice button */}
    <circle cx="110" cy="106" r="15" fill="#7D9B76" />
    <path d="M103 106C106 111 114 111 117 106" stroke="#FFFDF9" strokeWidth="2.5" strokeLinecap="round" />
    {/* Card text placeholders */}
    <rect x="78" y="138" width="64" height="8" rx="4" fill="#4A3B32" fillOpacity="0.75" />
    <rect x="84" y="152" width="52" height="6" rx="3" fill="#7B6558" fillOpacity="0.55" />
    <rect x="78" y="168" width="64" height="16" rx="8" fill="#C97A5B" />
    <text x="110" y="179" textAnchor="middle" fontSize="8" fill="#FFFDF9" fontWeight="bold">
      CALL FAMILY
    </text>
  </svg>
);

export const PersonAvatar: React.FC<{
  type: FamiliarPerson['avatarType'];
  photoUrl?: string;
  name: string;
  className?: string;
}> = ({ type, photoUrl, name, className = 'w-16 h-16' }) => {
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        className={`${className} rounded-full object-cover border-2 border-[#E8D5C4]`}
      />
    );
  }
  const bgColors: Record<FamiliarPerson['avatarType'], string> = {
    daughter: '#FBE8DA',
    son: '#E9F0E6',
    grandson: '#FAF0D7',
    spouse: '#F4DFD0',
    friend: '#E6ECEF',
    doctor: '#E9F0E6',
  };
  const shirtColors: Record<FamiliarPerson['avatarType'], string> = {
    daughter: '#C97A5B',
    son: '#7D9B76',
    grandson: '#D4A34A',
    spouse: '#9E6B55',
    friend: '#8496A0',
    doctor: '#5C7A56',
  };
  const hairColor = type === 'friend' || type === 'spouse' ? '#A89F99' : '#4A3B32';

  return (
    <svg viewBox="0 0 80 80" className={`${className} rounded-full shrink-0`} aria-label={name}>
      <circle cx="40" cy="40" r="39" fill={bgColors[type]} stroke="#E2D3C5" strokeWidth="2" />
      <path d="M18 72C21 56 30 52 40 52C50 52 59 56 62 72" fill={shirtColors[type]} />
      <circle cx="40" cy="34" r="14" fill="#E8B998" />
      {type === 'daughter' || type === 'friend' ? (
        <path d="M25 34C25 22 33 17 40 17C47 17 55 22 55 34C52 26 46 24 40 24C34 24 28 26 25 34Z" fill={hairColor} />
      ) : (
        <path d="M26 31C27 21 34 18 40 18C46 18 53 21 54 31C50 26 45 25 40 25C35 25 30 26 26 31Z" fill={hairColor} />
      )}
      <circle cx="35" cy="34" r="1.8" fill="#4A3B32" />
      <circle cx="45" cy="34" r="1.8" fill="#4A3B32" />
      <path d="M35 40C37 42.5 43 42.5 45 40" stroke="#4A3B32" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export const MemoryIllustration: React.FC<{
  illustrationKey: MemoryItem['illustrationKey'];
  photoUrl?: string;
  title: string;
  className?: string;
}> = ({ illustrationKey, photoUrl, title, className = 'w-full h-44' }) => {
  if (photoUrl) {
    return <img src={photoUrl} alt={title} className={`${className} object-cover rounded-2xl`} />;
  }

  const scenes: Record<MemoryItem['illustrationKey'], React.ReactNode> = {
    mango_orchard: (
      <svg viewBox="0 0 320 180" className="w-full h-full">
        <rect width="320" height="180" rx="16" fill="#FAF0D7" />
        <circle cx="265" cy="44" r="22" fill="#F2C864" />
        <path d="M0 140Q80 120 160 135T320 130V180H0Z" fill="#9DB896" />
        <rect x="115" y="75" width="18" height="72" rx="6" fill="#8B634B" />
        <circle cx="124" cy="64" r="42" fill="#7D9B76" />
        <circle cx="98" cy="74" r="26" fill="#6B8B65" />
        <circle cx="152" cy="72" r="28" fill="#8EAD87" />
        <ellipse cx="106" cy="62" rx="7" ry="9" fill="#E8A938" />
        <ellipse cx="138" cy="54" rx="7" ry="9" fill="#E8A938" />
        <ellipse cx="148" cy="76" rx="6" ry="8" fill="#E8A938" />
        <rect x="178" y="128" width="44" height="22" rx="6" fill="#C97A5B" />
      </svg>
    ),
    wedding: (
      <svg viewBox="0 0 320 180" className="w-full h-full">
        <rect width="320" height="180" rx="16" fill="#FBE8DA" />
        <path d="M40 20Q160 72 280 20" stroke="#D4A34A" strokeWidth="6" fill="none" strokeDasharray="8 8" />
        <path d="M70 20Q160 90 250 20" stroke="#C97A5B" strokeWidth="5" fill="none" strokeDasharray="6 10" />
        <circle cx="120" cy="46" r="10" fill="#E8A938" />
        <circle cx="160" cy="56" r="12" fill="#C97A5B" />
        <circle cx="200" cy="46" r="10" fill="#E8A938" />
        <ellipse cx="160" cy="145" rx="95" ry="18" fill="#F2D2BE" />
        <circle cx="135" cy="108" r="18" fill="#C97A5B" />
        <circle cx="185" cy="108" r="18" fill="#D4A34A" />
        <circle cx="160" cy="128" r="16" fill="#FAF0D7" stroke="#C97A5B" strokeWidth="3" />
      </svg>
    ),
    tea_garden: (
      <svg viewBox="0 0 320 180" className="w-full h-full">
        <rect width="320" height="180" rx="16" fill="#E9F0E6" />
        <rect x="0" y="130" width="320" height="50" fill="#E4C8B4" />
        <ellipse cx="160" cy="136" rx="52" ry="12" fill="#8B634B" />
        <rect x="138" y="102" width="44" height="32" rx="8" fill="#FFFDF9" stroke="#C97A5B" strokeWidth="3" />
        <path d="M182 110C192 110 192 126 182 126" stroke="#C97A5B" strokeWidth="3" fill="none" />
        <path d="M148 92Q152 80 148 72M162 92Q166 80 162 72" stroke="#7B6558" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
        <rect x="52" y="104" width="28" height="34" rx="4" fill="#C97A5B" />
        <path d="M66 104V74M66 88C54 84 52 72 62 72M66 84C78 80 80 68 70 68" stroke="#5C7A56" strokeWidth="4" strokeLinecap="round" fill="none" />
      </svg>
    ),
    music_vinyl: (
      <svg viewBox="0 0 320 180" className="w-full h-full">
        <rect width="320" height="180" rx="16" fill="#FAF0D7" />
        <rect x="75" y="42" width="170" height="106" rx="18" fill="#C97A5B" />
        <circle cx="132" cy="95" r="34" fill="#4A3B32" />
        <circle cx="132" cy="95" r="14" fill="#FBE8DA" />
        <circle cx="132" cy="95" r="4" fill="#4A3B32" />
        <rect x="180" y="64" width="46" height="44" rx="8" fill="#FAF0D7" />
        <path d="M196 96V76L212 72V92" stroke="#C97A5B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="192" cy="96" r="4" fill="#C97A5B" />
        <circle cx="208" cy="92" r="4" fill="#C97A5B" />
      </svg>
    ),
    family_picnic: (
      <svg viewBox="0 0 320 180" className="w-full h-full">
        <rect width="320" height="180" rx="16" fill="#E9F0E6" />
        <path d="M0 120H320V180H0Z" fill="#B6CEAF" />
        <polygon points="85,155 235,155 215,115 105,115" fill="#FBE8DA" stroke="#C97A5B" strokeWidth="3" />
        <circle cx="135" cy="94" r="14" fill="#C97A5B" />
        <circle cx="165" cy="88" r="16" fill="#7D9B76" />
        <circle cx="195" cy="96" r="13" fill="#D4A34A" />
      </svg>
    ),
    diwali: (
      <svg viewBox="0 0 320 180" className="w-full h-full">
        <rect width="320" height="180" rx="16" fill="#4A3B32" />
        <circle cx="95" cy="70" r="30" fill="#D4A34A" fillOpacity="0.22" />
        <circle cx="160" cy="60" r="38" fill="#D4A34A" fillOpacity="0.28" />
        <circle cx="225" cy="70" r="30" fill="#D4A34A" fillOpacity="0.22" />
        <path d="M72 115H118C114 134 76 134 72 115Z" fill="#C97A5B" />
        <path d="M132 112H188C182 136 138 136 132 112Z" fill="#C97A5B" />
        <path d="M202 115H248C244 134 206 134 202 115Z" fill="#C97A5B" />
        <path d="M95 88Q105 102 95 112Q85 102 95 88Z" fill="#F2C864" />
        <path d="M160 76Q172 95 160 109Q148 95 160 76Z" fill="#F2C864" />
        <path d="M225 88Q235 102 225 112Q215 102 225 88Z" fill="#F2C864" />
      </svg>
    ),
    temple: (
      <svg viewBox="0 0 320 180" className="w-full h-full">
        <rect width="320" height="180" rx="16" fill="#FBE8DA" />
        <path d="M100 148V92L160 44L220 92V148Z" fill="#FFFDF9" stroke="#C97A5B" strokeWidth="3" />
        <path d="M142 148V110C142 100 178 100 178 110V148" fill="#D4A34A" fillOpacity="0.45" />
        <circle cx="160" cy="36" r="7" fill="#D4A34A" />
      </svg>
    ),
    custom: (
      <svg viewBox="0 0 320 180" className="w-full h-full">
        <rect width="320" height="180" rx="16" fill="#FBE8DA" />
        <circle cx="160" cy="90" r="46" fill="#FAF0D7" />
        <path
          d="M160 116C160 116 134 99 134 78C134 69 141 63 150 63C155 63 158 66 160 69C162 66 165 63 170 63C179 63 186 69 186 78C186 99 160 116 160 116Z"
          fill="#C97A5B"
        />
      </svg>
    ),
  };

  return <div className={`${className} overflow-hidden rounded-2xl`}>{scenes[illustrationKey]}</div>;
};
