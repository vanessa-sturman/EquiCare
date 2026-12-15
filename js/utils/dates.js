export function escapeHtml(str = '') {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function isSafeImageUrl(url = '') {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (/^\/media\/[a-zA-Z0-9_-]{6,80}\.(jpg|jpeg|png|webp)$/.test(trimmed)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/.test(trimmed)) return true;
  return false;
}

export function safeImageUrl(url = '') {
  return isSafeImageUrl(url) ? escapeHtml(url.trim()) : '';
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isoToLocalDate(isoStr = '') {
  if (!isoStr) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return isoStr;
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function sanitizePhoneHref(phone = '') {
  return String(phone || '').replace(/[^\d+]/g, '');
}

export function addDaysISO(dateStr, days) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + Number(days || 0));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function daysBetween(fromDateStr, toDateStr = todayISO()) {
  if (!fromDateStr || !toDateStr) return null;
  const a = new Date(`${fromDateStr}T00:00:00`);
  const b = new Date(`${toDateStr}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
  return Math.round((b - a) / 86400000);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return escapeHtml(dateStr);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return escapeHtml(isoStr);
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Formats durations naturally without fractional weeks:
 * - Small periods (< 14 days): exact days ("1 day", "9 days")
 * - Longer periods (14–349 days): whole weeks ("2 weeks", "6 weeks", "22 weeks")
 * - Year+ (>= 350 days): whole years ("1 year", "2 years")
 */
export function formatDurationFriendly(days) {
  const n = Math.round(Math.abs(Number(days || 0)));
  if (n === 0) return '0 days';
  if (n < 14) return `${n} ${n === 1 ? 'day' : 'days'}`;
  if (n >= 350) {
    const yrs = Math.max(1, Math.round(n / 365));
    return `${yrs} ${yrs === 1 ? 'year' : 'years'}`;
  }
  const wks = Math.round(n / 7);
  return `${wks} ${wks === 1 ? 'week' : 'weeks'}`;
}

export function formatIntervalHuman(days) {
  const n = Number(days || 0);
  if (!n || n <= 0) return 'As needed';
  if (n >= 350 && n <= 380) return 'Every 1 year';
  if (n === 30) return 'Every 1 month';
  if (n === 7) return 'Every 1 week';
  if (n % 30 === 0 && n >= 60 && n < 360) {
    const mos = Math.round(n / 30);
    return `Every ${mos} ${mos === 1 ? 'month' : 'months'}`;
  }
  return `Every ${formatDurationFriendly(n)}`;
}

export function getDueStatus(nextDueDate) {
  if (!nextDueDate) {
    return { key: 'none', label: 'No schedule', badgeClass: 'badge-neutral', daysUntil: null };
  }
  const daysUntil = daysBetween(todayISO(), nextDueDate);
  if (daysUntil === null) {
    return { key: 'none', label: 'Invalid date', badgeClass: 'badge-neutral', daysUntil: null };
  }
  if (daysUntil < 0) {
    return {
      key: 'overdue',
      label: `Overdue ${formatDurationFriendly(Math.abs(daysUntil))}`,
      badgeClass: 'badge-danger',
      daysUntil,
    };
  }
  if (daysUntil === 0) {
    return { key: 'due-soon', label: 'Due today', badgeClass: 'badge-warn', daysUntil: 0 };
  }
  if (daysUntil <= 13) {
    return {
      key: 'due-soon',
      label: `Due in ${formatDurationFriendly(daysUntil)}`,
      badgeClass: 'badge-warn',
      daysUntil,
    };
  }
  return {
    key: 'ok',
    label: `In ${formatDurationFriendly(daysUntil)}`,
    badgeClass: 'badge-ok',
    daysUntil,
  };
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function sanitizeCost(costStr = '') {
  return String(costStr || '').trim().replace(/^\$+/, '');
}

/**
 * Strict cost validator — flags letters or invalid formats instead of silently accepting them.
 */
export function validateCostInput(raw = '') {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { valid: true, value: '' };
  const stripped = trimmed.replace(/^\$/, '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(stripped)) {
    return {
      valid: false,
      value: '',
      error: 'Please enter numbers only for cost (e.g., 145 or 145.50).',
    };
  }
  return { valid: true, value: stripped };
}

/**
 * Normalizes horse age inputs ("15", "15yrs", "15 year old", "2015", "8 months")
 * into a consistent display string and flags unusually old ages for confirmation.
 */
export function normalizeHorseAge(raw = '') {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { valid: true, display: '', years: null, warning: '' };

  const currentYear = new Date().getFullYear();

  // Round-trip formatted foal string (e.g., "Foal (born 2026)")
  const foalMatch = trimmed.match(/^foal(?:\s*\(\s*born\s+((?:19|20)\d{2})\s*\))?$/i);
  if (foalMatch) {
    const birthYear = foalMatch[1] ? Number(foalMatch[1]) : currentYear;
    if (birthYear > currentYear) {
      return { valid: false, error: `Birth year ${birthYear} is in the future — please double-check.` };
    }
    const yrs = currentYear - birthYear;
    return {
      valid: true,
      display: yrs === 0 ? `Foal (born ${birthYear})` : `${yrs} ${yrs === 1 ? 'year' : 'years'} (born ${birthYear})`,
      years: yrs,
      warning: '',
    };
  }

  // Months (e.g., "8 months", "6m", "10 mos") — anchored so trailing junk isn't accepted
  const monthMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*(?:m|mo|mos|month|months)$/i);
  if (monthMatch) {
    const mos = Math.round(Number(monthMatch[1]));
    if (mos <= 0) return { valid: false, error: 'Age in months must be greater than 0.' };
    if (mos > 600) {
      return { valid: false, error: `${mos} months looks like a typo — enter years (e.g., 15) or months (e.g., 8 months).` };
    }
    if (mos >= 24 && mos % 12 === 0) {
      const yrs = mos / 12;
      return {
        valid: true,
        display: `${yrs} ${yrs === 1 ? 'year' : 'years'}`,
        years: yrs,
        warning: yrs > 30 ? `${yrs} years is unusually old for a horse — are you sure this age is right?` : '',
      };
    }
    const yrsApprox = mos / 12;
    return {
      valid: true,
      display: `${mos} ${mos === 1 ? 'month' : 'months'}`,
      years: yrsApprox,
      warning: yrsApprox > 30 ? `${mos} months (~${Math.round(yrsApprox)} years) is unusually old for a horse — are you sure?` : '',
    };
  }

  // 4-digit birth year (e.g., "2015", "born 2015", "b. 2012")
  const yearMatch = trimmed.match(/^(?:born\s+|b\.?\s*)?((?:19|20)\d{2})$/i);
  if (yearMatch) {
    const birthYear = Number(yearMatch[1]);
    if (birthYear > currentYear) {
      return { valid: false, error: `Birth year ${birthYear} is in the future — please double-check.` };
    }
    const yrs = currentYear - birthYear;
    const display =
      yrs === 0
        ? `Foal (born ${birthYear})`
        : `${yrs} ${yrs === 1 ? 'year' : 'years'} (born ${birthYear})`;
    return {
      valid: true,
      display,
      years: yrs,
      warning: yrs > 30 ? `${yrs} years (born ${birthYear}) is unusually old for a horse — are you sure?` : '',
    };
  }

  // Standard years (e.g., "15", "15yrs", "15 year old", "15yo", "15 y/o", "15 years (born 2011)")
  const yrsMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*(?:y|yr|yrs|yo|y\/o|year|years|years?\s*old)?(?:\s*\(([^)]+)\))?$/i);
  if (yrsMatch) {
    const yrs = Number(yrsMatch[1]);
    if (!Number.isFinite(yrs) || yrs < 0) {
      return { valid: false, error: 'Please enter a valid age (e.g., 9, 15 years, or birth year like 2016).' };
    }
    if (yrs > 60) {
      return { valid: false, error: `${yrs} years looks like a typo (or did you mean a 4-digit birth year like 2015?).` };
    }
    const cleanNum = Number.isInteger(yrs) ? yrs : Number(yrs.toFixed(1));
    const suffix = yrsMatch[2] ? ` (${yrsMatch[2]})` : '';
    const display = `${cleanNum} ${cleanNum === 1 ? 'year' : 'years'}${suffix}`;
    return {
      valid: true,
      display,
      years: yrs,
      warning:
        yrs > 30
          ? `${display} is unusually old for a horse — are you sure this age is right?`
          : yrs === 0
          ? '0 years entered — did you mean to enter their age in months (e.g., 6 months)?'
          : '',
    };
  }

  return {
    valid: false,
    error: 'Enter age as a number, months, or birth year (e.g., 15, 8 months, or 2016).',
  };
}

/**
 * Normalizes horse height inputs ("16.1", "16.1hh", "16 hands 2", "162cm")
 * into a consistent "X.Y hh" display and flags unusually short/tall heights for confirmation.
 */
export function normalizeHorseHeight(raw = '') {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { valid: true, display: '', hands: null, warning: '' };

  // Round-trip formatted cm string (e.g., "16.0 hh (162 cm)")
  const roundTripCm = trimmed.match(/^(\d{1,2})\.([0-3])\s*hh\s*\(\s*(\d+(?:\.\d+)?)\s*cm\s*\)$/i);
  if (roundTripCm) {
    const whole = Number(roundTripCm[1]);
    const sub = Number(roundTripCm[2]);
    const cm = Math.round(Number(roundTripCm[3]));
    const display = `${whole}.${sub} hh (${cm} cm)`;
    let warning = '';
    if (whole >= 18) {
      warning = `${display} is unusually tall for a horse — are you sure this height is right?`;
    } else if (whole < 8) {
      warning = `${display} is unusually short (even smaller than most miniature horses) — are you sure?`;
    }
    return { valid: true, display, hands: whole + sub / 10, warning };
  }

  // Centimeters (e.g., "162cm", "162 cm")
  const cmMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*cm$/i);
  if (cmMatch) {
    const cm = Number(cmMatch[1]);
    if (!Number.isFinite(cm) || cm < 40 || cm > 250) {
      return { valid: false, error: `${cm} cm looks out of range for a horse — please double-check.` };
    }
    const totalInches = Math.round(cm / 2.54);
    const wholeHands = Math.floor(totalInches / 4);
    const remInches = totalInches % 4;
    const handsVal = wholeHands + remInches / 10;
    const display = `${wholeHands}.${remInches} hh (${Math.round(cm)} cm)`;
    let warning = '';
    if (wholeHands >= 18) {
      warning = `${display} is unusually tall for a horse — are you sure this height is right?`;
    } else if (wholeHands < 8) {
      warning = `${display} is unusually short (even smaller than most miniature horses) — are you sure?`;
    }
    return { valid: true, display, hands: handsVal, warning };
  }

  // Hands formats: "16.1", "16.1hh", "16.1 hands", "16 hands 1", "16 1", "16"
  const hhMatch = trimmed.match(
    /^(\d{1,2})(?:(?:\.|\s+|\s*hands?\s*)(\d))?\s*(?:hh|h\.?h\.?|h|hands?|hands?\s*high|in|inches?)?$/i
  );
  if (hhMatch) {
    const whole = Number(hhMatch[1]);
    const sub = hhMatch[2] !== undefined ? Number(hhMatch[2]) : null;

    if (sub !== null && sub > 3) {
      return {
        valid: false,
        error: `Hands use .0 to .3 (there are 4 inches in a hand, e.g., ${whole}.1 hh or ${whole}.3 hh). If you meant centimetres, add "cm".`,
      };
    }
    if (whole <= 0 || whole > 25) {
      return { valid: false, error: `${trimmed} doesn’t look like a valid height in hands (e.g., 15.2 hh).` };
    }
    const display = sub !== null ? `${whole}.${sub} hh` : `${whole} hh`;
    const handsVal = whole + (sub || 0) / 10;
    let warning = '';
    if (whole >= 18) {
      warning = `${display} is unusually tall for a horse — are you sure this height is right?`;
    } else if (whole < 8) {
      warning = `${display} is unusually short (1 hand = 10 cm, so ${display} is only ~${Math.round(whole * 10.16)} cm tall) — are you sure?`;
    }
    return { valid: true, display, hands: handsVal, warning };
  }

  return {
    valid: false,
    error: 'Enter height in hands (e.g., 16.1 or 15 hh) or centimetres (e.g., 162 cm).',
  };
}

/**
 * Validates & formats New Zealand phone numbers (with international +country fallback).
 */
export function validateLocalPhone(raw = '') {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { valid: true, formatted: '' };

  if (/[a-zA-Z]/.test(trimmed)) {
    return {
      valid: false,
      error: 'Phone number cannot contain letters — enter digits only (e.g., 021 123 4567 or 06 356 5011).',
    };
  }

  const digitsOnly = trimmed.replace(/[^\d+]/g, '');
  if (!digitsOnly || (digitsOnly.includes('+') && !digitsOnly.startsWith('+'))) {
    return {
      valid: false,
      error: 'Please check the phone number format (e.g., 021 123 4567 or +64 21 123 4567).',
    };
  }

  // NZ mobile: 02x + 6..8 digits (9–11 digits total)
  if (/^02\d{7,9}$/.test(digitsOnly)) {
    const p1 = digitsOnly.slice(0, 3);
    const rest = digitsOnly.slice(3);
    const formatted =
      rest.length === 7
        ? `${p1} ${rest.slice(0, 3)} ${rest.slice(3)}`
        : rest.length === 8
        ? `${p1} ${rest.slice(0, 4)} ${rest.slice(4)}`
        : `${p1} ${rest.slice(0, 3)} ${rest.slice(3)}`;
    return { valid: true, formatted };
  }

  // NZ landline: 03 / 04 / 06 / 07 / 09 + 7 digits (9 digits total)
  if (/^0[34679]\d{7}$/.test(digitsOnly)) {
    return {
      valid: true,
      formatted: `${digitsOnly.slice(0, 2)} ${digitsOnly.slice(2, 5)} ${digitsOnly.slice(5)}`,
    };
  }

  // NZ toll-free: 0800 / 0508 + 6–7 digits
  if (/^0(?:800|508)\d{6,7}$/.test(digitsOnly)) {
    return {
      valid: true,
      formatted: `${digitsOnly.slice(0, 4)} ${digitsOnly.slice(4, 7)} ${digitsOnly.slice(7)}`,
    };
  }

  // NZ international: +64 followed by 8–10 digits (not starting with 0)
  if (/^\+64[2-9]\d{7,9}$/.test(digitsOnly)) {
    return { valid: true, formatted: trimmed };
  }

  // Other international format: +<country> 8–15 digits total
  if (/^\+[1-9]\d{7,14}$/.test(digitsOnly) && !digitsOnly.startsWith('+64')) {
    return { valid: true, formatted: trimmed };
  }

  return {
    valid: false,
    error: 'Doesn’t look like a valid NZ phone number (e.g., 021 123 4567, 06 356 5011, 0800 123 456, or +country code). Please double-check.',
  };
}

/**
 * Resilient mobile/HTTP copy cascade:
 * 1. navigator.clipboard.writeText (HTTPS / localhost)
 * 2. Offscreen textarea + execCommand('copy') (works on many HTTP LAN phones)
 * 3. Calls fallbackModal(text) so user can tap-and-hold copy on any device
 */
export async function copyTextResilient(text, app, title = 'Copy for Your Vet') {
  if (!text) return false;

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      app.toast('Copied to clipboard!');
      return true;
    } catch {
      // Fall through to legacy copy
    }
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (ok) {
      app.toast('Copied to clipboard!');
      return true;
    }
  } catch {
    // Fall through to modal fallback
  }

  if (app?.openCopyFallbackModal) {
    app.openCopyFallbackModal(title, text);
  }
  return false;
}

export async function shareOrCopyText(text, title, app) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return true;
    } catch (err) {
      if (err?.name === 'AbortError') return false;
    }
  }
  return copyTextResilient(text, app, title);
}
