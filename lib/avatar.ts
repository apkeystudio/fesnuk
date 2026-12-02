function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function makeAvatar(
  initials: string,
  bgTop: string,
  bgBottom: string,
  accent = '#ffffff',
  style: 'person' | 'gamer' | 'cute' | 'sketch' = 'person'
): string {
  const safeInitials = escapeXml(initials.slice(0, 2).toUpperCase());

  if (style === 'gamer') {
    return toDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${bgTop}"/>
            <stop offset="100%" stop-color="${bgBottom}"/>
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill="url(#g)"/>
        <circle cx="60" cy="46" r="22" fill="#fde4cf"/>
        <path d="M24 114c4-24 20-34 36-34s32 10 36 34" fill="#1e293b"/>
        <path d="M35 44c0-17 11-28 25-28s25 11 25 28" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>
        <rect x="30" y="38" width="9" height="18" rx="4" fill="${accent}"/>
        <rect x="81" y="38" width="9" height="18" rx="4" fill="${accent}"/>
        <circle cx="52" cy="48" r="2.5" fill="#1e293b"/>
        <circle cx="68" cy="48" r="2.5" fill="#1e293b"/>
        <path d="M54 57q6 5 12 0" fill="none" stroke="#b45309" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    `);
  }

  if (style === 'cute') {
    return toDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${bgTop}"/>
            <stop offset="100%" stop-color="${bgBottom}"/>
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill="url(#g)"/>
        <polygon points="30,45 40,20 55,38" fill="#f59e0b"/>
        <polygon points="90,45 80,20 65,38" fill="#f59e0b"/>
        <circle cx="60" cy="64" r="30" fill="#fbbf24"/>
        <ellipse cx="60" cy="72" rx="14" ry="10" fill="#fef3c7"/>
        <circle cx="49" cy="57" r="3.5" fill="#1f2937"/>
        <circle cx="71" cy="57" r="3.5" fill="#1f2937"/>
        <ellipse cx="60" cy="68" rx="4.5" ry="3" fill="#1f2937"/>
        <path d="M53 75q7 5 14 0" fill="none" stroke="#1f2937" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
    `);
  }

  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bgTop}"/>
          <stop offset="100%" stop-color="${bgBottom}"/>
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#g)"/>
      <circle cx="60" cy="44" r="21" fill="rgba(255,255,255,0.22)"/>
      <path d="M22 114c6-25 22-35 38-35s32 10 38 35" fill="rgba(255,255,255,0.2)"/>
      <text x="60" y="72" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="700" fill="${accent}">${safeInitials}</text>
    </svg>
  `);
}

export function makeIllustration(
  title: string,
  subtitle: string,
  c1: string,
  c2: string,
  badge?: string
): string {
  const safeTitle = escapeXml(title);
  const safeSub = escapeXml(subtitle);
  const safeBadge = badge ? escapeXml(badge) : '';

  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="380" viewBox="0 0 600 380">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="600" height="380" fill="url(#bg)"/>
      <circle cx="510" cy="70" r="95" fill="rgba(255,255,255,0.08)"/>
      <circle cx="95" cy="310" r="120" fill="rgba(0,0,0,0.14)"/>
      <path d="M0 280 Q150 220 320 270 T600 245 L600 380 L0 380 Z" fill="rgba(0,0,0,0.18)"/>
      ${
        safeBadge
          ? `<rect x="28" y="28" width="136" height="30" rx="6" fill="rgba(0,0,0,0.45)"/>
             <text x="96" y="48" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#ffffff">${safeBadge}</text>`
          : ''
      }
      <text x="300" y="182" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="800" fill="#ffffff">${safeTitle}</text>
      <text x="300" y="218" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="500" fill="rgba(255,255,255,0.88)">${safeSub}</text>
    </svg>
  `);
}

export function makeStoryCover(
  headline: string,
  subline: string,
  c1: string,
  c2: string
): string {
  const safeHead = escapeXml(headline);
  const safeSub = escapeXml(subline);

  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="240" height="400" viewBox="0 0 240 400">
      <defs>
        <linearGradient id="sbg" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="240" height="400" fill="url(#sbg)"/>
      <circle cx="190" cy="85" r="70" fill="rgba(255,255,255,0.12)"/>
      <circle cx="45" cy="295" r="85" fill="rgba(0,0,0,0.16)"/>
      <rect x="20" y="135" width="200" height="110" rx="12" fill="rgba(0,0,0,0.28)"/>
      <text x="120" y="180" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="800" fill="#ffffff">${safeHead}</text>
      <text x="120" y="210" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="600" fill="#fde68a">${safeSub}</text>
    </svg>
  `);
}

export function makeGameCover(
  title: string,
  c1: string,
  c2: string,
  accent: string
): string {
  const safeTitle = escapeXml(title);
  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="180" height="230" viewBox="0 0 180 230">
      <defs>
        <linearGradient id="gb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="180" height="230" fill="url(#gb)"/>
      <polygon points="0,165 180,125 180,230 0,230" fill="rgba(0,0,0,0.38)"/>
      <circle cx="90" cy="90" r="42" fill="${accent}" opacity="0.24"/>
      <polygon points="90,56 116,105 64,105" fill="${accent}" opacity="0.85"/>
      <text x="90" y="192" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="800" letter-spacing="0.8" fill="#ffffff">${safeTitle}</text>
    </svg>
  `);
}
