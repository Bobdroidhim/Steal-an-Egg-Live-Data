import { useId, useState } from 'react';
import {
  RARITY_STYLES,
  type EggEntry,
  type EggPattern,
} from '../shared/eggData';

interface EggVisualProps {
  egg: Pick<
    EggEntry,
    | 'id'
    | 'name'
    | 'rarity'
    | 'biome'
    | 'pattern'
    | 'shellPrimary'
    | 'shellSecondary'
    | 'imageUrl'
    | 'assetId'
  >;
  mutationName?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

function resolveSafeImageUrl(
  imageUrl?: string,
  assetId?: string
): string | null {
  if (imageUrl) {
    try {
      const parsed = new URL(imageUrl);
      if (parsed.protocol === 'https:') {
        return parsed.toString();
      }
    } catch {
      // Fall through
    }
  }
  if (assetId && /^\d{1,18}$/.test(assetId.trim())) {
    return `https://www.roblox.com/asset-thumbnail/image?assetId=${assetId.trim()}&width=420&height=420&format=png`;
  }
  return null;
}

function deterministicPattern(id: string): EggPattern {
  const patterns: EggPattern[] = [
    'spots',
    'stripes',
    'frost',
    'swirl',
    'cracks',
    'crown',
    'stars',
    'vines',
  ];
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return patterns[hash % patterns.length];
}

const SIZE_MAP = {
  sm: 44,
  md: 64,
  lg: 96,
  xl: 132,
};

export function EggVisual({
  egg,
  mutationName = 'Normal',
  size = 'md',
  className = '',
}: EggVisualProps) {
  const uid = useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);

  const safeImg = resolveSafeImageUrl(egg.imageUrl, egg.assetId);
  const px = SIZE_MAP[size];

  if (safeImg && !imgFailed && mutationName === 'Normal') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-slate-950/60 shrink-0 ${className}`}
        style={{ width: px, height: px }}
      >
        <img
          src={safeImg}
          alt={egg.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain p-1"
        />
      </div>
    );
  }

  const rarityStyle = RARITY_STYLES[egg.rarity];
  const pattern = egg.pattern || deterministicPattern(egg.id);
  const mutLower = mutationName.toLowerCase();

  let primary = egg.shellPrimary || '#1E293B';
  let secondary = egg.shellSecondary || rarityStyle.color;

  if (mutLower.includes('golden')) {
    primary = '#D97706';
    secondary = '#FEF08A';
  } else if (mutLower.includes('diamond')) {
    primary = '#0284C7';
    secondary = '#E0F2FE';
  } else if (mutLower.includes('candycane')) {
    primary = '#E11D48';
    secondary = '#F8FAFC';
  } else if (mutLower.includes('vine')) {
    primary = '#065F46';
    secondary = '#34D399';
  } else if (mutLower.includes('frosted')) {
    primary = '#0F172A';
    secondary = '#7DD3FC';
  } else if (mutLower.includes('celestial')) {
    primary = '#1E1B4B';
    secondary = '#C084FC';
  }

  const isRainbow = mutLower.includes('rainbow');
  const isHighRarity = ['Cosmic', 'Secret', 'Eternal', 'Divine'].includes(
    egg.rarity
  );

  const shellGradId = `shell-${uid}`;
  const specGradId = `spec-${uid}`;
  const rainbowGradId = `rainbow-${uid}`;
  const clipId = `clip-${uid}`;
  const auraGradId = `aura-${uid}`;

  // Smooth anatomical egg silhouette path in a 100x116 viewBox
  const eggPath =
    'M 50 12 C 69 12, 84 42, 84 68 C 84 91, 69 104, 50 104 C 31 104, 16 91, 16 68 C 16 42, 31 12, 50 12 Z';

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 ${className}`}
      style={{ width: px, height: px }}
    >
      <svg
        viewBox="0 0 100 116"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={`${mutationName !== 'Normal' ? `${mutationName} ` : ''}${egg.name} egg artwork`}
      >
        <defs>
          <clipPath id={clipId}>
            <path d={eggPath} />
          </clipPath>

          <radialGradient id={shellGradId} cx="36%" cy="30%" r="72%">
            <stop offset="0%" stopColor={secondary} stopOpacity="0.92" />
            <stop offset="42%" stopColor={primary} stopOpacity="1" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0.96" />
          </radialGradient>

          <linearGradient id={rainbowGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FB7185" />
            <stop offset="25%" stopColor="#FACC15" />
            <stop offset="50%" stopColor="#34D399" />
            <stop offset="75%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>

          <radialGradient id={specGradId} cx="32%" cy="24%" r="48%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
            <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={auraGradId} cx="50%" cy="55%" r="50%">
            <stop offset="0%" stopColor={rarityStyle.color} stopOpacity="0.38" />
            <stop offset="70%" stopColor={rarityStyle.color} stopOpacity="0.08" />
            <stop offset="100%" stopColor={rarityStyle.color} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Rarity Aura Glow */}
        {isHighRarity && (
          <ellipse cx="50" cy="60" rx="46" ry="50" fill={`url(#${auraGradId})`} />
        )}

        {/* Ground Shadow */}
        <ellipse cx="50" cy="107" rx="25" ry="5.5" fill="rgba(2, 6, 23, 0.58)" />

        {/* Base 3D Egg Body */}
        <path
          d={eggPath}
          fill={isRainbow ? `url(#${rainbowGradId})` : `url(#${shellGradId})`}
        />

        {/* Procedural Surface Patterns clipped inside Egg */}
        <g clipPath={`url(#${clipId})`}>
          {pattern === 'spots' && (
            <g fill={secondary} fillOpacity="0.55">
              <circle cx="34" cy="44" r="6" />
              <circle cx="64" cy="36" r="5" />
              <circle cx="58" cy="66" r="8" />
              <circle cx="30" cy="78" r="7" />
              <circle cx="68" cy="86" r="5.5" />
              <circle cx="46" cy="92" r="4" />
            </g>
          )}

          {pattern === 'stripes' && (
            <g
              stroke={secondary}
              strokeWidth="7.5"
              strokeOpacity="0.68"
              strokeLinecap="round"
            >
              <line x1="10" y1="34" x2="90" y2="18" />
              <line x1="8" y1="56" x2="92" y2="40" />
              <line x1="8" y1="78" x2="92" y2="62" />
              <line x1="12" y1="98" x2="88" y2="84" />
            </g>
          )}

          {pattern === 'frost' && (
            <g
              stroke={secondary}
              strokeWidth="2.2"
              strokeOpacity="0.72"
              fill="none"
            >
              <polygon points="50,24 63,39 50,54 37,39" />
              <polygon points="34,58 46,72 34,86 22,72" />
              <polygon points="66,56 78,70 66,84 54,70" />
              <line x1="50" y1="18" x2="50" y2="96" strokeOpacity="0.35" />
            </g>
          )}

          {pattern === 'swirl' && (
            <g
              fill="none"
              stroke={secondary}
              strokeWidth="3.2"
              strokeOpacity="0.65"
            >
              <path d="M 16 46 Q 50 32, 84 54" />
              <path d="M 14 68 Q 52 54, 86 76" />
              <path d="M 22 88 Q 52 78, 80 94" />
            </g>
          )}

          {pattern === 'cracks' && (
            <g
              fill="none"
              stroke={secondary}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.82"
            >
              <polyline points="50,14 44,32 56,44 42,60 54,76 46,96" />
              <polyline points="56,44 72,50 80,62" />
              <polyline points="42,60 26,64 19,76" />
            </g>
          )}

          {pattern === 'crown' && (
            <g>
              <path
                d="M 14 58 L 28 46 L 40 58 L 50 42 L 60 58 L 72 46 L 86 58 L 86 67 L 14 67 Z"
                fill={secondary}
                fillOpacity="0.72"
              />
              <circle cx="50" cy="34" r="4.5" fill={secondary} />
            </g>
          )}

          {pattern === 'stars' && (
            <g fill={secondary} fillOpacity="0.85">
              <circle cx="36" cy="38" r="2.6" />
              <circle cx="62" cy="44" r="3.2" />
              <circle cx="46" cy="64" r="2.8" />
              <circle cx="70" cy="72" r="2.2" />
              <circle cx="30" cy="76" r="3" />
              <circle cx="54" cy="88" r="2.5" />
            </g>
          )}

          {pattern === 'vines' && (
            <g
              fill="none"
              stroke={secondary}
              strokeWidth="3"
              strokeLinecap="round"
              strokeOpacity="0.78"
            >
              <path d="M 22 92 C 26 68, 46 58, 38 30" />
              <path d="M 76 86 C 64 68, 56 50, 68 24" />
              <ellipse cx="32" cy="54" rx="5" ry="2.6" fill={secondary} fillOpacity="0.6" />
              <ellipse cx="64" cy="46" rx="5" ry="2.6" fill={secondary} fillOpacity="0.6" />
            </g>
          )}

          {/* Mutation Overlays */}
          {mutLower.includes('candycane') && (
            <g stroke="#FFFFFF" strokeWidth="4" strokeOpacity="0.45">
              <line x1="12" y1="22" x2="88" y2="96" />
              <line x1="12" y1="48" x2="68" y2="104" />
            </g>
          )}

          {mutLower.includes('vine') && pattern !== 'vines' && (
            <g
              fill="none"
              stroke="#34D399"
              strokeWidth="2.8"
              strokeOpacity="0.85"
            >
              <path d="M 20 88 C 34 68, 42 52, 32 24" />
              <path d="M 78 90 C 66 72, 54 54, 66 26" />
            </g>
          )}

          {mutLower.includes('diamond') && (
            <polygon
              points="50,28 66,52 50,76 34,52"
              fill="none"
              stroke="#E0F2FE"
              strokeWidth="2"
              strokeOpacity="0.7"
            />
          )}

          {/* 3D Specular Gloss + Rim Shading */}
          <path d={eggPath} fill={`url(#${specGradId})`} />
        </g>

        {/* Crisp Outline */}
        <path
          d={eggPath}
          fill="none"
          stroke={rarityStyle.color}
          strokeOpacity={isHighRarity ? 0.72 : 0.38}
          strokeWidth="2"
        />

        {/* Subtle Apex Crown Gem for Divine / Eternal */}
        {(egg.rarity === 'Divine' || egg.rarity === 'Eternal') && (
          <polygon
            points="50,4 56,11 50,18 44,11"
            fill={rarityStyle.color}
            stroke="#020617"
            strokeWidth="1"
          />
        )}
      </svg>
    </div>
  );
}
