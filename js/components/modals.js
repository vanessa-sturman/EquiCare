import { EQUINE_AILMENTS } from '../data/ailments.js';
import { CARE_CATEGORIES, CORE_CARE_CATEGORIES, getCategoryMeta } from '../data/seedData.js';
import { icon } from '../icons.js';
import { saveHostGeminiKey, testHostGeminiConnection } from '../services/gemini.js';
import {
  addHealthCheckin,
  deleteHorse,
  exportBackupJson,
  getActiveHorse,
  getActiveSchedulesForCategory,
  getAIStatus,
  getEstimatedHorseWeightKg,
  getHorseCareRecords,
  getHorseCheckins,
  getHubStatus,
  getMostUrgentRecordForCategory,
  getState,
  importBackupJson,
  isStaticHosted,
  pairWithPin,
  resetToSampleData,
  uploadMediaImage,
  upsertCareRecord,
  upsertCareRecordsBatch,
  upsertHorse,
} from '../services/storage.js';
import {
  addDaysISO,
  copyTextResilient,
  escapeHtml,
  formatDate,
  isoToLocalDate,
  normalizeHorseAge,
  normalizeHorseHeight,
  safeImageUrl,
  sanitizeCost,
  sanitizePhoneHref,
  todayISO,
  validateCostInput,
  validateLocalPhone,
} from '../utils/dates.js';
import { compressImageFile } from '../utils/video.js';

const backdrop = () => document.getElementById('modal-backdrop');
const container = () => document.getElementById('modal-container');

export function closeModal() {
  backdrop()?.classList.add('hidden');
  const el = container();
  if (el) {
    el.innerHTML = '';
    el.classList.remove('modal-wide');
  }
}

export function initModalBackdrop() {
  backdrop()?.addEventListener('click', (e) => {
    if (e.target === backdrop()) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !backdrop()?.classList.contains('hidden')) {
      closeModal();
    }
  });
}

function showModal(html, wide = false) {
  const el = container();
  if (!el) return;
  el.classList.toggle('modal-wide', wide);
  el.innerHTML = html;
  backdrop()?.classList.remove('hidden');
  el.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', closeModal));
}

/**
 * COPY FALLBACK MODAL (for HTTP LAN phones where clipboard API is blocked)
 */
export function openCopyFallbackModal(title, text) {
  showModal(`
    <div class="modal-header">
      <div>
        <h2>${escapeHtml(title || 'Copy Text')}</h2>
        <p style="font-size:0.84rem;color:var(--text-muted);margin-top:3px;">Tap and hold inside the box below to copy for your vet.</p>
      </div>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close">${icon('x')}</button>
    </div>
    <textarea id="copy-fallback-ta" class="textarea" rows="8" readonly>${escapeHtml(text)}</textarea>
    <div class="modal-footer">
      <button type="button" class="btn btn-primary" data-close-modal>Done</button>
    </div>
  `);
  const ta = container()?.querySelector('#copy-fallback-ta');
  if (ta) {
    ta.focus();
    ta.select();
  }
}

/**
 * TEXT / SEND TO VET MODAL
 * Works reliably on both Windows/Mac desktop (copies ready-to-send brief) AND phones (launches SMS app)!
 */
export function openTextVetModal({ phone = '', vetName = '', message = '' }, app) {
  const cleanPhone = sanitizePhoneHref(phone);
  const displayVet = vetName ? `${vetName}${phone ? ` (${phone})` : ''}` : phone || 'Your Vet';
  const subtitleText = cleanPhone
    ? 'On a computer, copy this message to paste into WhatsApp, email, or Messages. On a phone, tap <strong>Open SMS App</strong>.'
    : 'Copy this message to paste into WhatsApp, email, or SMS. Add your vet’s phone number in <strong>Edit Profile</strong> to enable one-tap SMS &amp; calling.';

  showModal(`
    <div class="modal-header">
      <div>
        <h2>Send Summary to ${escapeHtml(displayVet)}</h2>
        <p style="font-size:0.84rem;color:var(--text-muted);margin-top:3px;">${subtitleText}</p>
      </div>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close">${icon('x')}</button>
    </div>

    <div class="field" style="margin-bottom:14px;">
      <label for="vet-msg-textarea">Message (you can edit before sending)</label>
      <textarea id="vet-msg-textarea" class="textarea" rows="5">${escapeHtml(message)}</textarea>
    </div>

    <div class="modal-footer" style="justify-content:space-between;flex-wrap:wrap;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${
          cleanPhone
            ? `<a class="btn btn-secondary btn-sm" id="vet-sms-link" href="sms:${escapeHtml(cleanPhone)}?body=${encodeURIComponent(message)}" style="text-decoration:none;">
                ${icon('message')} Open SMS App (Phone)
              </a>
              <a class="btn btn-ghost btn-sm" href="tel:${escapeHtml(cleanPhone)}" style="text-decoration:none;">
                ${icon('phone')} Call ${escapeHtml(phone)}
              </a>`
            : ''
        }
      </div>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn btn-primary" id="vet-msg-copy-btn">${icon('copy')} Copy Message</button>
      </div>
    </div>
  `);

  const el = container();
  const ta = el.querySelector('#vet-msg-textarea');
  const smsLink = el.querySelector('#vet-sms-link');

  ta?.addEventListener('input', () => {
    if (smsLink && cleanPhone) {
      smsLink.href = `sms:${cleanPhone}?body=${encodeURIComponent(ta.value)}`;
    }
  });

  el.querySelector('#vet-msg-copy-btn')?.addEventListener('click', async () => {
    const ok = await copyTextResilient(ta?.value || message, app, 'Copy Vet Summary');
    if (ok) closeModal();
  });
}

/**
 * PHONE PAIRING PIN MODAL (shown only on remote LAN devices before pairing)
 */
export function openPairingModal(app) {
  showModal(`
    <div class="modal-header">
      <div>
        <h2>Pair This Phone with Your EquiCare PC Hub</h2>
        <p style="font-size:0.85rem;color:var(--text-muted);margin-top:3px;">Enter the 6-digit Phone PIN shown in the EquiCare terminal window on your computer.</p>
      </div>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close">${icon('x')}</button>
    </div>
    <form id="pair-pin-form" style="display:flex;flex-direction:column;gap:14px;">
      <div class="field">
        <label for="pair-pin-input">6-Digit Pairing PIN</label>
        <input id="pair-pin-input" class="input" inputmode="numeric" maxlength="6" placeholder="e.g., 453024" required autocomplete="one-time-code" />
      </div>
      <div id="pair-error" style="font-size:0.84rem;color:var(--danger);font-weight:600;"></div>
      <div class="modal-footer" style="margin-top:4px;">
        <button type="submit" class="btn btn-primary">Connect Phone</button>
      </div>
    </form>
  `);
  const el = container();
  el.querySelector('#pair-pin-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = el.querySelector('#pair-pin-input').value.trim();
    const errEl = el.querySelector('#pair-error');
    errEl.textContent = '';
    try {
      await pairWithPin(pin);
      closeModal();
      app.toast('Phone paired with EquiCare hub!');
    } catch (err) {
      errEl.textContent = err.message || 'Pairing failed.';
    }
  });
}

/**
 * ADD / EDIT HORSE MODAL
 * Features prominent profile photo picker, smart Age/Height formatting,
 * NZ/international phone validation, and confirmation prompts for unusual ages/heights.
 */
export function openHorseModal(existingHorse = null, app) {
  const isEdit = Boolean(existingHorse?.id);
  let avatarDataUrl = safeImageUrl(existingHorse?.avatarDataUrl) ? existingHorse.avatarDataUrl : '';

  const renderAvatarPreview = (url, nameVal) => {
    const safe = safeImageUrl(url);
    return safe
      ? `<img src="${safe}" alt="Horse profile photo" />`
      : escapeHtml((nameVal || 'H').trim().slice(0, 1).toUpperCase() || 'H');
  };

  showModal(`
    <div class="modal-header">
      <div>
        <h2>${isEdit ? `Edit ${escapeHtml(existingHorse.name)}` : 'Add a Horse Profile'}</h2>
        <p style="font-size:0.85rem;color:var(--text-muted);margin-top:3px;">Add a profile photo, basic stats, and vet/farrier contacts.</p>
      </div>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close">${icon('x')}</button>
    </div>

    <form id="horse-form" class="form-grid" novalidate>
      <!-- Prominent Profile Picture Card -->
      <div class="field full" style="background:var(--bg);border:1px solid var(--border);border-radius:14px;padding:14px;flex-direction:row;align-items:center;gap:14px;flex-wrap:wrap;">
        <div class="horse-avatar" id="horse-avatar-preview" style="width:70px;height:70px;background:var(--hunter);font-size:1.5rem;flex-shrink:0;">
          ${renderAvatarPreview(avatarDataUrl, existingHorse?.name)}
        </div>
        <div style="flex:1;min-width:170px;">
          <div style="font-weight:700;font-size:0.9rem;margin-bottom:3px;">Horse Profile Picture</div>
          <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:8px;">Shows on your dashboard banner and horse profile.</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <label class="btn btn-secondary btn-sm" for="horse-photo-file" style="cursor:pointer;">
              ${icon('camera')} <span id="horse-photo-btn-text">${avatarDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
              <input type="file" id="horse-photo-file" accept="image/*" class="hidden" />
            </label>
            <button type="button" class="btn btn-ghost btn-sm ${avatarDataUrl ? '' : 'hidden'}" id="clear-horse-avatar">Remove</button>
          </div>
        </div>
      </div>

      <div class="field">
        <label for="h-name">Horse Name *</label>
        <input id="h-name" class="input" required value="${escapeHtml(existingHorse?.name || '')}" placeholder="e.g., Willow" />
      </div>
      <div class="field">
        <label for="h-breed">Breed</label>
        <input id="h-breed" class="input" value="${escapeHtml(existingHorse?.breed || '')}" placeholder="e.g., Warmblood, Thoroughbred" />
      </div>
      <div class="field">
        <label for="h-age">Age or Birth Year</label>
        <input id="h-age" class="input" value="${escapeHtml(existingHorse?.age || '')}" placeholder="e.g., 15, 8 months, or 2016" />
        <span class="field-hint" id="h-age-hint">Type 15, 15yrs, or a birth year — we’ll format it cleanly.</span>
      </div>
      <div class="field">
        <label for="h-sex">Sex</label>
        <select id="h-sex" class="select">
          ${['Mare', 'Gelding', 'Stallion', 'Colt', 'Filly']
            .map((s) => `<option value="${s}" ${(existingHorse?.sex || 'Mare') === s ? 'selected' : ''}>${s}</option>`)
            .join('')}
        </select>
      </div>
      <div class="field">
        <label for="h-height">Height (hands or cm)</label>
        <input id="h-height" class="input" value="${escapeHtml(existingHorse?.height || '')}" placeholder="e.g., 16.1, 15 hh, or 162 cm" />
        <span class="field-hint" id="h-height-hint">Hands use .0–.3 (e.g., 16.1 hh) or add “cm”.</span>
      </div>
      <div class="field">
        <label for="h-color">Colour &amp; Markings</label>
        <input id="h-color" class="input" value="${escapeHtml(existingHorse?.color || '')}" placeholder="e.g., Bay with star, or Dapple Grey" />
      </div>
      <div class="field full">
        <label for="h-chip">Microchip / Passport / Registration #</label>
        <input id="h-chip" class="input" value="${escapeHtml(existingHorse?.microchip || '')}" placeholder="Optional" />
      </div>
      <div class="field">
        <label for="h-vet-name">Vet / Clinic Name</label>
        <input id="h-vet-name" class="input" value="${escapeHtml(existingHorse?.vetName || '')}" placeholder="e.g., Totally Vets" />
      </div>
      <div class="field">
        <label for="h-vet-phone">Vet Emergency Phone</label>
        <input id="h-vet-phone" type="tel" class="input" value="${escapeHtml(existingHorse?.vetPhone || '')}" placeholder="e.g., 06 356 5011 or 021 123 4567" />
        <span class="field-hint" id="h-vet-phone-hint"></span>
      </div>
      <div class="field">
        <label for="h-farrier-name">Farrier Name</label>
        <input id="h-farrier-name" class="input" value="${escapeHtml(existingHorse?.farrierName || '')}" placeholder="e.g., Sam Reid" />
      </div>
      <div class="field">
        <label for="h-farrier-phone">Farrier Phone</label>
        <input id="h-farrier-phone" type="tel" class="input" value="${escapeHtml(existingHorse?.farrierPhone || '')}" placeholder="e.g., 027 123 4567" />
        <span class="field-hint" id="h-farrier-phone-hint"></span>
      </div>
      <div class="field full">
        <label for="h-notes">Feed, Shoeing &amp; Medical Notes</label>
        <textarea id="h-notes" class="textarea" placeholder="Allergies, supplements, barefoot/shod notes, pasture limits...">${escapeHtml(existingHorse?.notes || '')}</textarea>
      </div>

      <div id="horse-form-error" class="field full hidden" style="color:var(--danger);font-size:0.84rem;font-weight:600;"></div>

      <div class="modal-footer field full" style="flex-direction:row;justify-content:space-between;align-items:center;">
        <div>
          ${
            isEdit
              ? `<button type="button" class="btn btn-danger-soft btn-sm" id="delete-horse-btn">${icon('trash')} Delete Horse</button>`
              : ''
          }
        </div>
        <div style="display:flex;gap:10px;">
          <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Save Profile' : 'Add Horse'}</button>
        </div>
      </div>
    </form>
  `);

  const el = container();
  const clearBtn = el.querySelector('#clear-horse-avatar');
  const formErrEl = el.querySelector('#horse-form-error');
  const ageInput = el.querySelector('#h-age');
  const ageHint = el.querySelector('#h-age-hint');
  const heightInput = el.querySelector('#h-height');
  const heightHint = el.querySelector('#h-height-hint');
  const vetPhoneInput = el.querySelector('#h-vet-phone');
  const vetPhoneHint = el.querySelector('#h-vet-phone-hint');
  const farrierPhoneInput = el.querySelector('#h-farrier-phone');
  const farrierPhoneHint = el.querySelector('#h-farrier-phone-hint');

  let pendingCompressedAvatar = '';

  // Live formatting previews for Age & Height
  ageInput?.addEventListener('input', () => {
    const val = ageInput.value.trim();
    if (!val) {
      ageHint.textContent = 'Type 15, 15yrs, or a birth year — we’ll format it cleanly.';
      ageHint.style.color = '';
      return;
    }
    const check = normalizeHorseAge(val);
    if (!check.valid) {
      ageHint.textContent = check.error;
      ageHint.style.color = 'var(--danger)';
    } else if (check.warning) {
      ageHint.textContent = `Displays as “${check.display}” — ${check.warning}`;
      ageHint.style.color = 'var(--warn)';
    } else {
      ageHint.textContent = `Will display as: ${check.display}`;
      ageHint.style.color = 'var(--hunter)';
    }
  });

  heightInput?.addEventListener('input', () => {
    const val = heightInput.value.trim();
    if (!val) {
      heightHint.textContent = 'Hands use .0–.3 (e.g., 16.1 hh) or add “cm”.';
      heightHint.style.color = '';
      return;
    }
    const check = normalizeHorseHeight(val);
    if (!check.valid) {
      heightHint.textContent = check.error;
      heightHint.style.color = 'var(--danger)';
    } else if (check.warning) {
      heightHint.textContent = `Displays as “${check.display}” — unusual height, we’ll ask you to confirm.`;
      heightHint.style.color = 'var(--warn)';
    } else {
      heightHint.textContent = `Will display as: ${check.display}`;
      heightHint.style.color = 'var(--hunter)';
    }
  });

  const bindPhoneHint = (inputEl, hintEl) => {
    inputEl?.addEventListener('input', () => {
      const val = inputEl.value.trim();
      if (!val) {
        hintEl.textContent = '';
        hintEl.style.color = '';
        return;
      }
      const check = validateLocalPhone(val);
      if (!check.valid) {
        hintEl.textContent = check.error;
        hintEl.style.color = 'var(--danger)';
      } else {
        hintEl.textContent = `Valid number: ${check.formatted}`;
        hintEl.style.color = 'var(--hunter)';
      }
    });
  };
  bindPhoneHint(vetPhoneInput, vetPhoneHint);
  bindPhoneHint(farrierPhoneInput, farrierPhoneHint);

  const photoBtnText = el.querySelector('#horse-photo-btn-text');

  el.querySelector('#horse-photo-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      pendingCompressedAvatar = await compressImageFile(file, 480, 0.84);
      avatarDataUrl = pendingCompressedAvatar;
      const preview = el.querySelector('#horse-avatar-preview');
      if (preview) preview.innerHTML = renderAvatarPreview(avatarDataUrl, el.querySelector('#h-name')?.value);
      clearBtn?.classList.remove('hidden');
      if (photoBtnText) photoBtnText.textContent = 'Change Photo';
      app.toast('Photo selected! Click Save to keep it.');
    } catch (err) {
      app.toast(err.message || 'Could not process photo.', true);
    }
  });

  clearBtn?.addEventListener('click', () => {
    pendingCompressedAvatar = '';
    avatarDataUrl = '';
    const preview = el.querySelector('#horse-avatar-preview');
    if (preview) preview.innerHTML = renderAvatarPreview('', el.querySelector('#h-name')?.value);
    clearBtn.classList.add('hidden');
    if (photoBtnText) photoBtnText.textContent = 'Upload Photo';
  });

  el.querySelector('#delete-horse-btn')?.addEventListener('click', () => {
    if (
      confirm(
        `Delete ${existingHorse.name} and all of their care records, health checks, and gait logs? This can’t be undone.`
      )
    ) {
      deleteHorse(existingHorse.id);
      closeModal();
      app.toast(`${existingHorse.name} removed.`);
    }
  });

  const showFormError = (msg, focusEl) => {
    formErrEl.textContent = msg;
    formErrEl.classList.remove('hidden');
    focusEl?.focus();
  };

  el.querySelector('#horse-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    formErrEl.classList.add('hidden');

    const nameInput = el.querySelector('#h-name');
    const name = nameInput.value.trim();
    if (!name) {
      showFormError('Please enter your horse’s name.', nameInput);
      return;
    }

    const ageCheck = normalizeHorseAge(ageInput.value);
    if (!ageCheck.valid) {
      ageHint.textContent = ageCheck.error;
      ageHint.style.color = 'var(--danger)';
      showFormError(ageCheck.error, ageInput);
      return;
    }

    const heightCheck = normalizeHorseHeight(heightInput.value);
    if (!heightCheck.valid) {
      heightHint.textContent = heightCheck.error;
      heightHint.style.color = 'var(--danger)';
      showFormError(heightCheck.error, heightInput);
      return;
    }

    const vetPhoneCheck = validateLocalPhone(vetPhoneInput.value);
    if (!vetPhoneCheck.valid) {
      vetPhoneHint.textContent = vetPhoneCheck.error;
      vetPhoneHint.style.color = 'var(--danger)';
      showFormError(`Vet phone: ${vetPhoneCheck.error}`, vetPhoneInput);
      return;
    }

    const farrierPhoneCheck = validateLocalPhone(farrierPhoneInput.value);
    if (!farrierPhoneCheck.valid) {
      farrierPhoneHint.textContent = farrierPhoneCheck.error;
      farrierPhoneHint.style.color = 'var(--danger)';
      showFormError(`Farrier phone: ${farrierPhoneCheck.error}`, farrierPhoneInput);
      return;
    }

    // Confirm unusual age or height values (asks user to double-check without locking out genuine outliers)
    const warnings = [ageCheck.warning, heightCheck.warning].filter(Boolean);
    if (warnings.length) {
      const ok = confirm(`Just double-checking before saving:\n\n• ${warnings.join('\n• ')}\n\nClick OK to keep these details, or Cancel to edit them.`);
      if (!ok) return;
    }

    const submitBtn = el.querySelector('#horse-form button[type="submit"]');
    if (submitBtn) {
      if (submitBtn.disabled) return;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }

    try {
      let finalAvatar = avatarDataUrl;
      if (pendingCompressedAvatar) {
        finalAvatar = await uploadMediaImage(pendingCompressedAvatar);
      }

      upsertHorse({
        ...(isEdit ? { id: existingHorse.id } : {}),
        name,
        breed: el.querySelector('#h-breed').value.trim(),
        age: ageCheck.display,
        sex: el.querySelector('#h-sex').value,
        height: heightCheck.display,
        color: el.querySelector('#h-color').value.trim(),
        microchip: el.querySelector('#h-chip').value.trim(),
        vetName: el.querySelector('#h-vet-name').value.trim(),
        vetPhone: vetPhoneCheck.formatted,
        farrierName: el.querySelector('#h-farrier-name').value.trim(),
        farrierPhone: farrierPhoneCheck.formatted,
        notes: el.querySelector('#h-notes').value.trim(),
        avatarDataUrl: finalAvatar,
      });
      closeModal();
      app.toast(isEdit ? `${name}'s profile updated!` : `${name} added to EquiCare!`);
    } catch (err) {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = isEdit ? 'Save Profile' : 'Add Horse';
      }
      showFormError(err.message || 'Could not save horse profile.', submitBtn);
    }
  });
}

/**
 * Splits a stored day count into friendly number + unit for the Care modal
 * (e.g., 42 -> 6 weeks, 180 -> 6 months, 365 -> 1 year, 9 -> 9 days).
 */
function daysToFriendlyRepeat(days) {
  const n = Number(days || 0);
  if (!n || n <= 0) return { amount: 0, unit: 'weeks' };
  if (n === 365 || n === 366) return { amount: 1, unit: 'years' };
  if (n % 365 === 0) return { amount: n / 365, unit: 'years' };
  if (n % 30 === 0 && n >= 30) return { amount: n / 30, unit: 'months' };
  if (n >= 7 && n % 7 === 0) return { amount: n / 7, unit: 'weeks' };
  return { amount: n, unit: 'days' };
}

function friendlyRepeatToDays(amount, unit) {
  const n = Math.max(0, Math.round(Number(amount || 0)));
  if (n === 0) return 0;
  if (unit === 'years') return n * 365;
  if (unit === 'months') return n * 30;
  if (unit === 'weeks') return n * 7;
  return n;
}

/**
 * ADD / EDIT CARE RECORD MODAL
 * - Clean Repeat Every (number + Days/Weeks/Months/Years) with automatic read-only Next Reminder preview (no confusing second date picker!)
 * - Strict numeric Cost validation with inline error prompt
 */
export function openCareModal(initial = {}, app) {
  const state = getState();
  const allHorses = state.horses || [];
  const horse =
    (initial?.horseId ? allHorses.find((h) => h.id === initial.horseId) : null) || getActiveHorse();
  if (!horse) {
    app.toast('Add a horse profile first before logging care.');
    openHorseModal(null, app);
    return;
  }
  const isEdit = Boolean(initial?.id);
  const showBulkPicker = !isEdit && allHorses.length > 1;
  const preselectedIds = new Set(
    showBulkPicker && initial?.bulkMode ? allHorses.map((h) => h.id) : [horse.id]
  );

  const category = initial?.category || 'hooves';
  const meta = getCategoryMeta(category);
  const dateVal = initial?.date || todayISO();
  const initialDays = initial?.intervalDays ?? meta.defaultIntervalDays;
  const repeat = daysToFriendlyRepeat(initialDays);

  showModal(`
    <div class="modal-header">
      <div>
        <h2 id="care-modal-heading">${
          isEdit
            ? 'Edit Care Entry'
            : preselectedIds.size > 1
            ? `Log Care (${preselectedIds.size} Horses)`
            : `Log Care for ${escapeHtml(horse.name)}`
        }</h2>
        <p style="font-size:0.84rem;color:var(--text-muted);margin-top:3px;">Record vaccines, dental floats, worming, farrier trims, saddle &amp; tack checks, or vet &amp; vitals.</p>
      </div>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close">${icon('x')}</button>
    </div>

    <form id="care-form" class="form-grid" novalidate>
      ${
        showBulkPicker
          ? `<div class="field full bulk-horse-picker">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <label style="margin:0;">Apply to Horses (<span id="bulk-horse-count">${preselectedIds.size}</span> selected)</label>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="btn btn-ghost btn-sm" id="bulk-select-all" style="padding:2px 7px;font-size:0.75rem;">Select all (${allHorses.length})</button>
                  <button type="button" class="btn btn-ghost btn-sm" id="bulk-select-one" style="padding:2px 7px;font-size:0.75rem;">Just ${escapeHtml(horse.name)}</button>
                </div>
              </div>
              <div class="bulk-horse-chips" id="bulk-horse-chips">
                ${allHorses
                  .map(
                    (h) => `
                  <label class="bulk-horse-chip ${preselectedIds.has(h.id) ? 'selected' : ''}">
                    <input type="checkbox" name="bulkHorseId" value="${escapeHtml(h.id)}" ${preselectedIds.has(h.id) ? 'checked' : ''} />
                    <span>${escapeHtml(h.name)}</span>
                  </label>
                `
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      <div class="field">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <label for="c-category" style="margin:0;">Category</label>
          <button type="button" class="info-text-link" id="c-category-info-btn" title="What is this checkup and why does it matter?">
            ${icon('info')} <span>Why this matters</span>
          </button>
        </div>
        <select id="c-category" class="select">
          ${CARE_CATEGORIES.map(
            (c) => `<option value="${escapeHtml(c.id)}" ${c.id === category ? 'selected' : ''}>${escapeHtml(c.label)}</option>`
          ).join('')}
        </select>
      </div>

      <div class="field">
        <label for="c-date">Date Done *</label>
        <input id="c-date" type="date" class="input" required value="${escapeHtml(dateVal)}" />
      </div>

      <div id="c-category-info-box" class="callout callout-info field full hidden" style="padding:12px 14px;font-size:0.82rem;flex-direction:column;align-items:stretch;gap:6px;"></div>

      <div class="field full">
        <label for="c-title">Treatment / Entry Title *</label>
        <input id="c-title" class="input" required value="${escapeHtml(initial?.title || '')}" placeholder="e.g., ${escapeHtml(meta.examples)}" />
      </div>

      <!-- Single clean Repeat Interval (replaces confusing Next Due Date box) -->
      <div class="field full">
        <label for="c-repeat-amount">Repeat Reminder Every (0 = one-off, no reminder)</label>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <input id="c-repeat-amount" type="number" min="0" max="730" class="input" style="max-width:110px;" value="${repeat.amount}" />
          <select id="c-repeat-unit" class="select" style="max-width:150px;">
            <option value="days" ${repeat.unit === 'days' ? 'selected' : ''}>Days</option>
            <option value="weeks" ${repeat.unit === 'weeks' ? 'selected' : ''}>Weeks</option>
            <option value="months" ${repeat.unit === 'months' ? 'selected' : ''}>Months</option>
            <option value="years" ${repeat.unit === 'years' ? 'selected' : ''}>Years</option>
          </select>
          <span id="c-next-preview" style="font-size:0.82rem;font-weight:600;color:var(--hunter);margin-left:4px;"></span>
        </div>
      </div>

      <div class="field">
        <label for="c-provider" id="c-provider-label">${escapeHtml(meta.providerLabel)}</label>
        <input id="c-provider" class="input" value="${escapeHtml(initial?.provider || '')}" placeholder="Name or product used" />
      </div>

      <div class="field">
        <label for="c-cost" id="c-cost-label">${preselectedIds.size > 1 ? 'Cost per horse (Optional, numbers only)' : 'Cost (Optional, numbers only)'}</label>
        <input id="c-cost" inputmode="decimal" class="input" value="${escapeHtml(sanitizeCost(initial?.cost || ''))}" placeholder="e.g., 145" />
        <span class="field-hint" id="c-cost-error" style="color:var(--danger);font-weight:600;"></span>
      </div>

      <div class="field full">
        <label for="c-notes">Notes (Temp / Pulse / Breathing, Batch #, worm test results, hoof notes)</label>
        <textarea id="c-notes" class="textarea" placeholder="Any findings or reminders for next time...">${escapeHtml(initial?.notes || '')}</textarea>
      </div>

      <div class="modal-footer field full" style="flex-direction:row;">
        <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
        <button type="submit" id="care-submit-btn" class="btn btn-primary">${
          isEdit
            ? 'Save Changes'
            : preselectedIds.size > 1
            ? `Save for ${preselectedIds.size} Horses`
            : 'Save Entry'
        }</button>
      </div>
    </form>
  `);

  const el = container();
  const catEl = el.querySelector('#c-category');
  const dateEl = el.querySelector('#c-date');
  const repeatAmtEl = el.querySelector('#c-repeat-amount');
  const repeatUnitEl = el.querySelector('#c-repeat-unit');
  const nextPreviewEl = el.querySelector('#c-next-preview');
  const titleEl = el.querySelector('#c-title');
  const provLabel = el.querySelector('#c-provider-label');
  const costEl = el.querySelector('#c-cost');
  const costErrEl = el.querySelector('#c-cost-error');
  const submitBtn = el.querySelector('#care-submit-btn');
  const modalHeading = el.querySelector('#care-modal-heading');

  const getSelectedHorseIds = () => {
    if (!showBulkPicker) return [horse.id];
    return Array.from(el.querySelectorAll('input[name="bulkHorseId"]:checked')).map((cb) => cb.value);
  };

  const syncBulkUi = () => {
    if (!showBulkPicker) return;
    const boxes = el.querySelectorAll('input[name="bulkHorseId"]');
    let count = 0;
    let singleName = horse.name;
    boxes.forEach((cb) => {
      cb.closest('.bulk-horse-chip')?.classList.toggle('selected', cb.checked);
      if (cb.checked) {
        count += 1;
        const found = allHorses.find((h) => h.id === cb.value);
        if (found) singleName = found.name;
      }
    });
    const countEl = el.querySelector('#bulk-horse-count');
    if (countEl) countEl.textContent = String(count);
    const costLabelEl = el.querySelector('#c-cost-label');
    if (costLabelEl) {
      costLabelEl.textContent =
        count > 1 ? 'Cost per horse (Optional, numbers only)' : 'Cost (Optional, numbers only)';
    }
    if (submitBtn) {
      submitBtn.textContent = count > 1 ? `Save for ${count} Horses` : 'Save Entry';
    }
    if (modalHeading) {
      modalHeading.textContent =
        count > 1 ? `Log Care (${count} Horses)` : count === 1 ? `Log Care for ${singleName}` : 'Log Care';
    }
  };

  el.querySelectorAll('input[name="bulkHorseId"]').forEach((cb) => {
    cb.addEventListener('change', syncBulkUi);
  });
  el.querySelector('#bulk-select-all')?.addEventListener('click', () => {
    el.querySelectorAll('input[name="bulkHorseId"]').forEach((cb) => {
      cb.checked = true;
    });
    syncBulkUi();
  });
  el.querySelector('#bulk-select-one')?.addEventListener('click', () => {
    el.querySelectorAll('input[name="bulkHorseId"]').forEach((cb) => {
      cb.checked = cb.value === horse.id;
    });
    syncBulkUi();
  });

  const getComputedSchedule = () => {
    const days = friendlyRepeatToDays(repeatAmtEl.value, repeatUnitEl.value);
    const nextDueDate = days > 0 && dateEl.value ? addDaysISO(dateEl.value, days) : '';
    return { days, nextDueDate };
  };

  const updatePreview = () => {
    const { days, nextDueDate } = getComputedSchedule();
    if (days > 0 && nextDueDate) {
      nextPreviewEl.textContent = `Next reminder: ${formatDate(nextDueDate)}`;
      nextPreviewEl.style.color = 'var(--hunter)';
    } else {
      nextPreviewEl.textContent = 'One-off entry (no repeat)';
      nextPreviewEl.style.color = 'var(--text-muted)';
    }
  };
  updatePreview();

  const updateCategoryInfoBox = () => {
    const infoBox = el.querySelector('#c-category-info-box');
    if (!infoBox) return;
    const cm = getCategoryMeta(catEl.value);
    const g = cm.guide;
    if (!g) {
      infoBox.innerHTML = '';
      return;
    }
    infoBox.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <strong>Why ${escapeHtml(cm.label)} Matters</strong>
        <button type="button" class="btn btn-ghost btn-sm" id="c-close-info-box" style="padding:2px 6px;font-size:0.74rem;">Hide</button>
      </div>
      <div><strong>What it is:</strong> ${escapeHtml(g.whatItIs)}</div>
      <div><strong>Why it’s important:</strong> ${escapeHtml(g.whyItMatters)}</div>
      <div><strong>How often:</strong> ${escapeHtml(g.howOften)}</div>
    `;
    infoBox.querySelector('#c-close-info-box')?.addEventListener('click', () => {
      infoBox.classList.add('hidden');
    });
  };
  updateCategoryInfoBox();

  el.querySelector('#c-category-info-btn')?.addEventListener('click', () => {
    const infoBox = el.querySelector('#c-category-info-box');
    if (!infoBox) return;
    updateCategoryInfoBox();
    infoBox.classList.toggle('hidden');
  });

  catEl.addEventListener('change', () => {
    const newMeta = getCategoryMeta(catEl.value);
    const nextRep = daysToFriendlyRepeat(newMeta.defaultIntervalDays);
    repeatAmtEl.value = nextRep.amount;
    repeatUnitEl.value = nextRep.unit;
    titleEl.placeholder = `e.g., ${newMeta.examples}`;
    provLabel.textContent = newMeta.providerLabel;
    updateCategoryInfoBox();
    updatePreview();
  });

  dateEl.addEventListener('change', updatePreview);
  repeatAmtEl.addEventListener('input', updatePreview);
  repeatUnitEl.addEventListener('change', updatePreview);

  costEl.addEventListener('input', () => {
    const check = validateCostInput(costEl.value);
    costErrEl.textContent = check.valid ? '' : check.error;
  });

  el.querySelector('#care-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!dateEl.value) {
      app.toast('Please pick the date this was done.', true);
      dateEl.focus();
      return;
    }
    const title = titleEl.value.trim();
    if (!title) {
      app.toast('Please enter a title for this entry.', true);
      titleEl.focus();
      return;
    }

    const costCheck = validateCostInput(costEl.value);
    if (!costCheck.valid) {
      costErrEl.textContent = costCheck.error;
      app.toast(costCheck.error, true);
      costEl.focus();
      return;
    }

    const targetHorseIds = getSelectedHorseIds();
    if (!targetHorseIds.length) {
      app.toast('Please tick at least one horse to save this care entry.', true);
      return;
    }

    const { days, nextDueDate } = getComputedSchedule();
    const providerVal = el.querySelector('#c-provider').value.trim();
    const notesVal = el.querySelector('#c-notes').value.trim();

    if (isEdit) {
      upsertCareRecord({
        id: initial.id,
        horseId: horse.id,
        category: catEl.value,
        date: dateEl.value,
        title,
        intervalDays: days,
        nextDueDate,
        provider: providerVal,
        cost: costCheck.value,
        notes: notesVal,
      });
      closeModal();
      app.toast('Care record updated!');
    } else {
      const batch = targetHorseIds.map((hId) => ({
        horseId: hId,
        category: catEl.value,
        date: dateEl.value,
        title,
        intervalDays: days,
        nextDueDate,
        provider: providerVal,
        cost: costCheck.value,
        notes: notesVal,
      }));
      upsertCareRecordsBatch(batch);
      closeModal();
      app.toast(
        targetHorseIds.length > 1
          ? `Logged “${title}” for ${targetHorseIds.length} horses!`
          : 'Care record saved!'
      );
    }
  });
}

/**
 * CHECKUP EDUCATIONAL INFO MODAL ("?" button on Core Care & Tack Fit cards)
 */
export function openCareInfoModal(categoryId, app) {
  const cat = getCategoryMeta(categoryId);
  const g = cat.guide || {};

  showModal(`
    <div class="modal-header">
      <div style="display:flex;align-items:center;gap:12px;">
        <div class="pillar-icon" style="width:40px;height:40px;flex-shrink:0;">${icon(cat.icon)}</div>
        <div>
          <h2 style="margin:0;">${escapeHtml(cat.label)}</h2>
          <p style="font-size:0.82rem;color:var(--text-muted);margin-top:2px;">What this checkup is &amp; why it keeps your horse comfortable</p>
        </div>
      </div>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close">${icon('x')}</button>
    </div>

    <div style="display:flex;flex-direction:column;gap:14px;">
      <div class="care-guide-block">
        <div class="care-guide-label">What it is</div>
        <p>${escapeHtml(g.whatItIs || '')}</p>
      </div>

      <div class="care-guide-block">
        <div class="care-guide-label">Why it’s important</div>
        <p>${escapeHtml(g.whyItMatters || '')}</p>
      </div>

      <div class="care-guide-block">
        <div class="care-guide-label">How often (NZ guide)</div>
        <p>${escapeHtml(g.howOften || '')}</p>
      </div>

      ${
        g.watchSigns?.length
          ? `<div class="care-guide-block">
              <div class="care-guide-label">Signs to book sooner or keep in mind</div>
              <ul class="care-guide-list">
                ${g.watchSigns.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
              </ul>
            </div>`
          : ''
      }
    </div>

    <div class="modal-footer" style="flex-direction:row;justify-content:space-between;align-items:center;margin-top:20px;">
      <button type="button" class="btn btn-secondary" id="care-info-log-btn">
        ${icon('plus')} Log ${escapeHtml(cat.shortLabel)}
      </button>
      <button type="button" class="btn btn-primary" data-close-modal>Got it</button>
    </div>
  `);

  container()
    .querySelector('#care-info-log-btn')
    ?.addEventListener('click', () => {
      const activeHorse = getActiveHorse();
      const latest =
        activeHorse && cat.id !== 'vet' ? getMostUrgentRecordForCategory(cat.id, activeHorse.id) : null;
      const today = todayISO();
      const interval = latest?.intervalDays ?? cat.defaultIntervalDays;
      openCareModal(
        {
          category: cat.id,
          title: latest?.title || '',
          date: today,
          intervalDays: interval,
          nextDueDate: interval > 0 ? addDaysISO(today, interval) : '',
          provider: latest?.provider || '',
          cost: sanitizeCost(latest?.cost || ''),
          notes: '',
        },
        app
      );
    });
}

/**
 * SETTINGS & HOST VAULT / BACKUP MODAL
 * Includes a plain-English 4-step walkthrough of what a Gemini API key is & how to connect it free!
 */
export function openSettingsModal(app) {
  const aiStatus = getAIStatus();
  const hub = getHubStatus();
  const staticMode = isStaticHosted();

  showModal(
    `
    <div class="modal-header">
      <div>
        <h2>${staticMode ? 'Settings &amp; Backup' : 'Settings, Live AI &amp; Backup'}</h2>
        <p style="font-size:0.85rem;color:var(--text-muted);margin-top:3px;">
          ${
            hub.connected
              ? 'Synced automatically between your computer and phone on home Wi-Fi.'
              : 'Saved privately in your browser on this device (no account required).'
          }
        </p>
      </div>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close">${icon('x')}</button>
    </div>

    <div style="display:flex;flex-direction:column;gap:18px;">
      ${
        staticMode
          ? `<div style="background:var(--bg);border:1px solid var(--border);border-radius:16px;padding:16px;">
              <h3 style="font-size:1.05rem;margin-bottom:6px;">EquiCare Free Beta Preview</h3>
              <p style="font-size:0.83rem;color:var(--text-muted);margin:0;">
                All horse profiles, care schedules, Yard Calendar, Bulk Care, live NZ weather &amp; rugging advice, Feed Guide, slow-motion gait player, Symptom Checker, and ${EQUINE_AILMENTS.length} built-in health guides work right here in your browser! Cloud sync and live conversational AI will be added for the full App Store release.
              </p>
            </div>`
          : `<!-- Host-Vault Gemini Key -->
      <div style="background:var(--bg);border:1px solid var(--border);border-radius:16px;padding:16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
          <h3 style="font-size:1.05rem;">Turn On Live Horse AI (Gemini)</h3>
          <a class="btn btn-secondary btn-sm" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
            Get Free Key at Google AI Studio ↗
          </a>
        </div>

        <p style="font-size:0.83rem;color:var(--text-muted);margin-bottom:10px;">
          Without a key, EquiCare searches our ${EQUINE_AILMENTS.length} built-in guides offline. Connecting a free <strong>Gemini API key</strong> (like a personal library card from Google) turns on custom conversational answers tailored to your horse, photo inspection, and AI gait video screening.
        </p>

        <details style="background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin-bottom:12px;" ${aiStatus.configured ? '' : 'open'}>
          <summary style="cursor:pointer;font-weight:700;font-size:0.82rem;color:var(--hunter);list-style:none;">
            How to get your free key (takes ~1 minute):
          </summary>
          <ol style="margin:8px 0 0 18px;padding:0;font-size:0.81rem;color:var(--text-muted);display:flex;flex-direction:column;gap:4px;">
            <li>Click <strong>Get Free Key at Google AI Studio ↗</strong> above and sign in with your Google account.</li>
            <li>Click the blue <strong>Create API key</strong> button.</li>
            <li>Click <strong>Copy</strong> next to your new API key (starts with <code>AQ.</code> or <code>AIzaSy</code>).</li>
            <li>Paste it into the box below and click <strong>Test &amp; Save Key</strong>. (Saved privately on this computer — never shared.)</li>
          </ol>
        </details>

        <div style="font-size:0.82rem;margin-bottom:10px;">
          Current status:
          <span id="settings-ai-status-badge">
            ${
              aiStatus.configured
                ? `<span class="badge badge-ok">Connected (${escapeHtml(aiStatus.keyPreview)})</span>`
                : `<span class="badge badge-neutral">Not connected yet (Offline guides active)</span>`
            }
          </span>
        </div>

        <div class="field">
          <label for="s-api-key">${aiStatus.configured ? 'Replace Gemini API Key (leave blank to keep current)' : 'Paste your Gemini API Key here'}</label>
          <input id="s-api-key" type="password" class="input" placeholder="AQ.... or AIzaSy..." autocomplete="off" />
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;flex-wrap:wrap;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="test-gemini-btn">
              ${icon('sparkles')} Test &amp; Save Key
            </button>
            ${
              aiStatus.configured
                ? `<button type="button" class="btn btn-danger-soft btn-sm" id="clear-gemini-btn">Remove Key</button>`
                : ''
            }
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="save-gemini-btn">Save Only</button>
        </div>
        <div id="gemini-test-status" style="font-size:0.82rem;margin-top:8px;"></div>
      </div>`
      }

      <!-- Backup & Restore -->
      <div style="background:var(--bg);border:1px solid var(--border);border-radius:16px;padding:16px;">
        <h3 style="font-size:1.05rem;margin-bottom:6px;">Backup &amp; Restore</h3>
        <p style="font-size:0.83rem;color:var(--text-muted);margin-bottom:12px;">
          Download a JSON backup of all your horse profiles, care logs, check-ins, and weather/rug/feed settings (your private API key is never included; uploaded photos are stored in <code>data/media/</code> on your computer).
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="btn btn-secondary btn-sm" id="export-backup-btn">
            ${icon('download')} Export Backup File
          </button>
          <label class="btn btn-secondary btn-sm" for="import-backup-file" style="cursor:pointer;">
            ${icon('upload')} Import Backup
            <input type="file" id="import-backup-file" accept=".json,application/json" class="hidden" />
          </label>
          <button type="button" class="btn btn-danger-soft btn-sm" id="reset-sample-btn" style="margin-left:auto;">
            Reset to Sample Horse
          </button>
        </div>
      </div>
    </div>
  `,
    true
  );

  const el = container();
  const keyInput = el.querySelector('#s-api-key');
  const statusEl = el.querySelector('#gemini-test-status');

  el.querySelector('#save-gemini-btn')?.addEventListener('click', async () => {
    const key = keyInput.value.trim();
    if (!key) {
      app.toast('Paste a key first, or click Remove Key to clear.');
      return;
    }
    try {
      await saveHostGeminiKey(key);
      app.toast('Gemini API key saved securely on your computer!');
      closeModal();
    } catch (err) {
      statusEl.innerHTML = `<span style="color:var(--danger);font-weight:600;">${escapeHtml(err.message)}</span>`;
    }
  });

  el.querySelector('#clear-gemini-btn')?.addEventListener('click', async () => {
    try {
      await saveHostGeminiKey('');
      app.toast('Gemini API key removed. Switched to built-in offline guides.');
      closeModal();
    } catch (err) {
      statusEl.innerHTML = `<span style="color:var(--danger);font-weight:600;">${escapeHtml(err.message)}</span>`;
    }
  });

  el.querySelector('#test-gemini-btn')?.addEventListener('click', async () => {
    const key = keyInput.value.trim();
    if (!key && !aiStatus.configured) {
      statusEl.innerHTML = `<span style="color:var(--warn);font-weight:600;">Paste your Gemini API key into the box above first.</span>`;
      keyInput?.focus();
      return;
    }
    statusEl.innerHTML = `<span style="color:var(--text-muted);">Testing Gemini AI connection...</span>`;
    try {
      await testHostGeminiConnection(key);
      const refreshed = getAIStatus();
      const badgeHost = el.querySelector('#settings-ai-status-badge');
      if (badgeHost && refreshed.configured) {
        badgeHost.innerHTML = `<span class="badge badge-ok">Connected (${escapeHtml(refreshed.keyPreview)})</span>`;
      }
      statusEl.innerHTML = `<span style="color:var(--ok);font-weight:700;">Connected &amp; saved! Live Gemini AI is ready.</span>`;
    } catch (err) {
      statusEl.innerHTML = `<span style="color:var(--danger);font-weight:600;">Connection failed: ${escapeHtml(err.message)}</span>`;
    }
  });

  el.querySelector('#export-backup-btn')?.addEventListener('click', () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `equicare-backup-${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    app.toast('Backup JSON downloaded!');
  });

  el.querySelector('#import-backup-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importBackupJson(text);
      closeModal();
      app.toast('Backup restored & synced!');
    } catch (err) {
      app.toast(`Import failed: ${err.message}`, true);
    }
  });

  el.querySelector('#reset-sample-btn')?.addEventListener('click', () => {
    if (confirm('Reset all horses and records back to the default sample horse (Willow)?')) {
      resetToSampleData();
      closeModal();
      app.toast('Sample horse restored.');
    }
  });
}

const BCS_OPTIONS = [
  { val: '', label: 'Skip / not checked today' },
  { val: '1', label: '1 / 9 — Poor / Emaciated (urgent vet & refeeding plan)' },
  { val: '2', label: '2 / 9 — Very Thin (prominent ribs, spine & pelvis)' },
  { val: '3', label: '3 / 9 — Thin (ribs clearly visible, sharp spine)' },
  { val: '4', label: '4 / 9 — Moderately Thin (faint outline of ribs)' },
  { val: '5', label: '5 / 9 — Ideal (ribs easily felt under smooth cover)' },
  { val: '6', label: '6 / 9 — Moderately Fleshy (soft fat over ribs & tailhead)' },
  { val: '7', label: '7 / 9 — Fleshy / Overweight (crest thickening, ribs harder to feel)' },
  { val: '8', label: '8 / 9 — Fat (cresty neck, crease down back)' },
  { val: '9', label: '9 / 9 — Extremely Fat (bulging fat pads, high laminitis risk)' },
];

const CHECKIN_ROWS = [
  { key: 'appetite', label: 'Appetite' },
  { key: 'drinking', label: 'Drinking / Water' },
  { key: 'manure', label: 'Manure' },
  { key: 'legsLumps', label: 'Legs, Hooves & Skin' },
  { key: 'movement', label: 'Movement / Comfort' },
];

/**
 * 30-SECOND WEEKLY HEALTH, WEIGHT & BODY CONDITION CHECK-IN MODAL
 */
export function openWeeklyCheckinModal(app, horseId = null) {
  const state = getState();
  const horse = (horseId ? state.horses.find((h) => h.id === horseId) : null) || getActiveHorse();
  if (!horse) {
    app.toast('Add a horse profile first.');
    openHorseModal(null, app);
    return;
  }
  const latestWeight = getEstimatedHorseWeightKg(horse.id);
  const selections = {
    appetite: 'normal',
    drinking: 'normal',
    manure: 'normal',
    legsLumps: 'normal',
    movement: 'normal',
  };

  showModal(`
    <div class="modal-header">
      <div>
        <h2>Weekly Health Check-In — ${escapeHtml(horse.name)}</h2>
        <p style="font-size:0.84rem;color:var(--text-muted);margin-top:3px;">Takes 30 seconds. Builds a simple health &amp; weight history so quiet changes are easy to spot.</p>
      </div>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close">${icon('x')}</button>
    </div>

    <form id="weekly-checkin-form" class="form-grid" novalidate>
      <div class="field full">
        <label for="wk-date">Date</label>
        <input id="wk-date" type="date" class="input" value="${todayISO()}" style="max-width:210px;" />
      </div>

      <div class="field full" style="gap:8px;">
        <label>Quick Observations</label>
        ${CHECKIN_ROWS.map(
          (row) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:var(--bg);border:1px solid var(--border);border-radius:11px;padding:8px 12px;">
            <span style="font-size:0.85rem;font-weight:600;">${escapeHtml(row.label)}</span>
            <div style="display:flex;gap:6px;" data-chk-group="${row.key}">
              <button type="button" class="zone-pill selected" data-chk-val="normal">Normal</button>
              <button type="button" class="zone-pill" data-chk-val="watch">Watch</button>
              <button type="button" class="zone-pill" data-chk-val="off">Off / Concern</button>
            </div>
          </div>
        `
        ).join('')}
      </div>

      <div class="field">
        <label for="wk-weight">Weight (kg, optional)</label>
        <input id="wk-weight" type="number" min="100" max="1100" step="1" class="input" placeholder="e.g., ${latestWeight}" />
        <span class="field-hint">Updates Feed Guide estimate automatically.</span>
      </div>

      <div class="field">
        <label for="wk-bcs">Body Condition Score (1–9, optional)</label>
        <select id="wk-bcs" class="select">
          ${BCS_OPTIONS.map((o) => `<option value="${o.val}">${escapeHtml(o.label)}</option>`).join('')}
        </select>
      </div>

      <div class="field full">
        <label for="wk-notes">Quick Note (Optional)</label>
        <textarea id="wk-notes" class="textarea" style="min-height:66px;" placeholder="e.g., Bright and keen on morning hack, slight fill in left hind after rain..."></textarea>
      </div>

      <div class="modal-footer field full" style="flex-direction:row;">
        <button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
        <button type="submit" class="btn btn-primary">${icon('check')} Save Check-In</button>
      </div>
    </form>
  `);

  const el = container();
  el.querySelectorAll('[data-chk-group]').forEach((group) => {
    const key = group.dataset.chkGroup;
    group.querySelectorAll('[data-chk-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.chkVal;
        selections[key] = val;
        group.querySelectorAll('[data-chk-val]').forEach((b) => {
          b.classList.remove('selected');
          b.style.background = '';
          b.style.borderColor = '';
          b.style.color = '';
        });
        if (val === 'normal') {
          btn.classList.add('selected');
        } else if (val === 'watch') {
          btn.style.background = '#d97706';
          btn.style.borderColor = '#d97706';
          btn.style.color = '#fff';
        } else {
          btn.style.background = 'var(--danger)';
          btn.style.borderColor = 'var(--danger)';
          btn.style.color = '#fff';
        }
      });
    });
  });

  el.querySelector('#weekly-checkin-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const rawWeight = el.querySelector('#wk-weight').value.trim();
    if (rawWeight && (!/^\d+$/.test(rawWeight) || Number(rawWeight) < 100 || Number(rawWeight) > 1100)) {
      app.toast('Enter weight between 100 and 1100 kg (numbers only), or leave blank.', true);
      el.querySelector('#wk-weight').focus();
      return;
    }
    const bcsVal = el.querySelector('#wk-bcs').value;
    addHealthCheckin({
      horseId: horse.id,
      date: el.querySelector('#wk-date').value || todayISO(),
      ...selections,
      weightKg: rawWeight ? Number(rawWeight) : null,
      bcs: bcsVal ? Number(bcsVal) : null,
      notes: el.querySelector('#wk-notes').value.trim(),
    });
    const anyOff = Object.values(selections).includes('off');
    closeModal();
    app.toast(
      anyOff
        ? 'Check-in saved — keep a close eye on the flagged items or call your vet if concerned.'
        : `Weekly check-in saved for ${horse.name}!`
    );
  });
}

/**
 * PRINTABLE / SAVE-AS-PDF VET HEALTH REPORT
 * Opens a clean formatted report sheet ready for Print -> Save as PDF (with modal fallback if popups blocked).
 */
export function openPrintableHealthReport(app) {
  const horse = getActiveHorse();
  if (!horse) {
    app.toast('Add a horse profile first.');
    return;
  }
  const state = getState();
  const careRecords = getHorseCareRecords(horse.id).slice(0, 20);
  const checkins = getHorseCheckins(horse.id).slice(0, 10);
  const wounds = state.woundAssessments.filter((w) => w.horseId === horse.id).slice(0, 8);
  const gaits = state.gaitAnalyses.filter((g) => g.horseId === horse.id).slice(0, 8);

  const reportCategories = [...CORE_CARE_CATEGORIES, getCategoryMeta('saddle')];
  const coreSchedulesHtml = reportCategories.map((cat) => {
    const schedules = getActiveSchedulesForCategory(cat.id, horse.id);
    if (!schedules.length) {
      return `<tr><td><strong>${escapeHtml(cat.label)}</strong></td><td>Not recorded</td><td>—</td><td>—</td></tr>`;
    }
    return schedules
      .map(
        (rec) => `<tr>
          <td><strong>${escapeHtml(cat.label)}</strong></td>
          <td>${escapeHtml(rec.title)}${rec.provider ? ` (${escapeHtml(rec.provider)})` : ''}</td>
          <td>${formatDate(rec.date)}</td>
          <td>${rec.nextDueDate ? formatDate(rec.nextDueDate) : '—'}</td>
        </tr>`
      )
      .join('');
  }).join('');

  const reportBody = `
    <div class="rpt-wrap">
      <div class="rpt-header">
        <div>
          <h1>EquiCare Health Summary — ${escapeHtml(horse.name)}</h1>
          <div class="rpt-meta">
            ${[horse.breed, horse.age, horse.sex, horse.height, horse.color].filter(Boolean).map(escapeHtml).join(' • ') || 'Horse Profile'}
            ${horse.microchip ? ` • ID/Microchip: ${escapeHtml(horse.microchip)}` : ''}
          </div>
        </div>
        <div class="rpt-date">Generated ${formatDate(todayISO())}</div>
      </div>

      ${horse.notes ? `<div class="rpt-box"><strong>Owner Care Notes:</strong> ${escapeHtml(horse.notes)}</div>` : ''}

      <div class="rpt-contacts">
        <div><strong>Vet:</strong> ${escapeHtml(horse.vetName || 'Not set')} ${horse.vetPhone ? `(${escapeHtml(horse.vetPhone)})` : ''}</div>
        <div><strong>Farrier:</strong> ${escapeHtml(horse.farrierName || 'Not set')} ${horse.farrierPhone ? `(${escapeHtml(horse.farrierPhone)})` : ''}</div>
      </div>

      <h2>Active Preventative Care Schedules</h2>
      <table>
        <thead><tr><th>Category</th><th>Latest Treatment / Product</th><th>Last Done</th><th>Next Due</th></tr></thead>
        <tbody>${coreSchedulesHtml}</tbody>
      </table>

      ${
        checkins.length
          ? `<h2>Recent Weight, Body Condition &amp; Weekly Check-Ins</h2>
             <table>
               <thead><tr><th>Date</th><th>Weight / BCS</th><th>Flags</th><th>Notes</th></tr></thead>
               <tbody>
                 ${checkins
                   .map((c) => {
                     const lbl = (v) => (v === 'off' ? 'Concern' : v === 'watch' ? 'Watch' : 'Normal');
                     const flags = CHECKIN_ROWS.filter((r) => c[r.key] !== 'normal').map(
                       (r) => `${r.label}: ${lbl(c[r.key])}`
                     );
                     return `<tr>
                       <td>${formatDate(c.date)}</td>
                       <td>${c.weightKg ? `${c.weightKg} kg` : '—'}${c.bcs ? ` · BCS ${c.bcs}/9` : ''}</td>
                       <td>${flags.length ? escapeHtml(flags.join(', ')) : 'All normal'}</td>
                       <td>${escapeHtml(c.notes || '—')}</td>
                     </tr>`;
                   })
                   .join('')}
               </tbody>
             </table>`
          : ''
      }

      ${
        wounds.length || gaits.length
          ? `<h2>Recent Symptom &amp; Movement Checks</h2>
             <ul>
               ${wounds
                 .map(
                   (w) =>
                     `<li><strong>${formatDate(isoToLocalDate(w.createdAt))} — ${escapeHtml(w.result.headline)}:</strong> ${escapeHtml(w.result.vetBrief || w.intake.description || '')}</li>`
                 )
                 .join('')}
               ${gaits
                 .map(
                   (g) =>
                     `<li><strong>${formatDate(isoToLocalDate(g.createdAt))} — ${escapeHtml(g.result.summaryTitle)} (${escapeHtml(g.result.observationLabel || 'Movement Log')}):</strong> ${escapeHtml(g.result.vetNote || '')}</li>`
                 )
                 .join('')}
             </ul>`
          : ''
      }

      ${
        careRecords.length
          ? `<h2>Care &amp; Vet History (Latest ${careRecords.length})</h2>
             <ul>
               ${careRecords
                 .map(
                   (r) =>
                     `<li><strong>${formatDate(r.date)} — ${escapeHtml(r.title)}</strong> (${escapeHtml(getCategoryMeta(r.category).shortLabel)})${r.provider ? ` • ${escapeHtml(r.provider)}` : ''}${r.notes ? `: ${escapeHtml(r.notes)}` : ''}</li>`
                 )
                 .join('')}
             </ul>`
          : ''
      }

      <p class="rpt-foot">EquiCare owner health log — for veterinary &amp; caregiver reference. Does not replace an in-person veterinary exam.</p>
    </div>
  `;

  const printWin = window.open('', '_blank', 'width=880,height=920');
  if (printWin) {
    printWin.document.open();
    printWin.document.write(`<!doctype html>
      <html lang="en"><head><meta charset="utf-8" />
      <title>EquiCare Health Report — ${escapeHtml(horse.name)}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1f2421; margin: 28px; line-height: 1.45; }
        .no-print { display:flex; gap:10px; margin-bottom:18px; padding-bottom:12px; border-bottom:1px solid #e2ddd2; }
        .no-print button { padding:8px 14px; border-radius:8px; border:1px solid #1e4d3b; background:#1e4d3b; color:#fff; font-weight:600; cursor:pointer; }
        .no-print button.sec { background:#fff; color:#1e4d3b; }
        .rpt-header { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; border-bottom:2px solid #1e4d3b; padding-bottom:10px; margin-bottom:14px; }
        h1 { font-size:20px; margin:0 0 4px; color:#1e4d3b; }
        h2 { font-size:14px; text-transform:uppercase; letter-spacing:0.04em; color:#1e4d3b; margin:18px 0 8px; border-bottom:1px solid #e2ddd2; padding-bottom:4px; }
        .rpt-meta, .rpt-date { font-size:12px; color:#555; }
        .rpt-box { background:#f7f4ee; padding:10px 12px; border-radius:8px; font-size:13px; margin-bottom:12px; }
        .rpt-contacts { display:flex; gap:24px; flex-wrap:wrap; font-size:13px; margin-bottom:10px; }
        table { width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:12px; }
        th, td { text-align:left; padding:6px 8px; border-bottom:1px solid #e5e0d5; }
        th { background:#f5f2eb; font-weight:700; }
        ul { margin:6px 0 12px 18px; padding:0; font-size:12.5px; }
        li { margin-bottom:4px; }
        .rpt-foot { font-size:11px; color:#666; margin-top:24px; border-top:1px solid #e2ddd2; padding-top:8px; }
        @media print { .no-print { display:none !important; } body { margin: 12mm; } }
      </style></head><body>
      <div class="no-print">
        <button onclick="window.print()">Print / Save as PDF</button>
        <button class="sec" onclick="window.close()">Close</button>
      </div>
      ${reportBody}
      </body></html>`);
    printWin.document.close();
    return;
  }

  // Fallback if browser blocked popup window
  showModal(
    `
    <div class="modal-header">
      <div>
        <h2>Health Report — ${escapeHtml(horse.name)}</h2>
        <p style="font-size:0.84rem;color:var(--text-muted);margin-top:3px;">Use your browser’s Print → Save as PDF, or copy the summary for your vet.</p>
      </div>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close">${icon('x')}</button>
    </div>
    <div style="max-height:60vh;overflow:auto;font-size:0.86rem;">${reportBody}</div>
  <div class="modal-footer">
      <button type="button" class="btn btn-secondary" data-close-modal>Close</button>
      <button type="button" class="btn btn-primary" onclick="window.print()">Print / Save PDF</button>
    </div>
  `,
    true
  );
}

const TOUR_SEEN_KEY = 'equicare_tour_seen_v1';

export function shouldShowFirstTimeTour() {
  try {
    return !localStorage.getItem(TOUR_SEEN_KEY);
  } catch {
    return false;
  }
}

export function markTourSeen() {
  try {
    localStorage.setItem(TOUR_SEEN_KEY, '1');
  } catch {
    // ignore
  }
}

const TOUR_STEPS = [
  {
    icon: 'home',
    badge: 'Step 1 of 5 · Welcome',
    title: 'Welcome to EquiCare',
    body: 'EquiCare is your calm, everyday horse care journal — built to help you stay on top of routine care, learn horse health in plain English, and know when something actually needs a vet.',
    tips: [
      'Open the Menu (☰ on phones, left sidebar on computers) to switch horses or open Calendar & Bulk Overview for a shared Yard Calendar and bulk care logging.',
      'Check the Weather & Rugging Advisor on your Dashboard for Morning, Midday & Evening cover advice tailored to your NZ town and horse’s coat.',
    ],
    navId: 'dashboard',
    navLabel: 'View Dashboard',
  },
  {
    icon: 'clipboard',
    badge: 'Step 2 of 5 · Care & Timeline',
    title: 'Care Schedule, Weekly Check-In & PDF Reports',
    body: 'Never lose track of vaccinations, teeth, worming, hooves, or vet checks. Set simple repeat reminders (in days, weeks, months, or years) and EquiCare tracks what’s coming up.',
    tips: [
      'Use the 30-second Weekly Check-In to log appetite, manure, legs, weight, and body condition — EquiCare spots quiet trends over time.',
      'Open the Full Health Timeline tab or tap Print / PDF for a clean summary you can hand to your vet or caregiver.',
    ],
    navId: 'care',
    navLabel: 'Open Care & Timeline',
  },
  {
    icon: 'stethoscope',
    badge: 'Step 3 of 5 · Health Checks',
    title: 'Symptom Checker',
    body: 'Spotted a scrape, bump, scab, or hoof worry? Tap the exact spot on the illustrated horse body map (including tendons and joints) and answer 4 quick safety checks.',
    tips: [
      'Saves photos locally so you can track healing day by day — holding a coin next to a lump helps track size.',
      'Calm, proportionate guidance: minor grazes get sensible home care, while real red flags (eyes, heavy bleeding, deep joint/tendon cuts) flag vet care promptly.',
    ],
    navId: 'wounds',
    navLabel: 'Try Symptom Checker',
  },
  {
    icon: 'video',
    badge: 'Step 4 of 5 · Movement',
    title: 'Gait & Movement Video',
    body: 'Upload a short 8–12 second walk or trot clip to watch in 0.25x slow-motion, step frame-by-frame, or get AI-assisted movement observations.',
    tips: [
      'Turn on the optional Head/Hip reference line or Stride Tapper whenever you want a closer look.',
      'Use the Text Vet button on any report to copy or text a concise summary straight to your vet.',
    ],
    navId: 'gait',
    navLabel: 'Open Gait Video',
  },
  {
    icon: 'sparkles',
    badge: 'Step 5 of 5 · AI, Feed & Library',
    title: `Ask EquiCare AI, Feed Guide & ${EQUINE_AILMENTS.length} NZ Guides`,
    body: `Ask any horse-care question in Ask EquiCare AI, estimate a forage-first daily ration in Feed & Nutrition, or browse ${EQUINE_AILMENTS.length} plain-English horse health guides offline anytime.`,
    tips: [
      'Everything works offline — connect an optional free Google AI connection in Settings & Backup whenever you want live custom AI answers, photo checks, and video screening.',
      'Reopen this tour anytime by clicking App Tour & Help (?) in the menu.',
    ],
    navId: 'assistant',
    navLabel: 'Open Ask EquiCare AI',
  },
];

/**
 * INTERACTIVE 5-STEP FIRST-TIME WELCOME TOUR & HELP GUIDE
 */
export function openAppTourModal(app, startStep = 0) {
  let stepIndex = Math.max(0, Math.min(TOUR_STEPS.length - 1, startStep));

  const renderStep = () => {
    const step = TOUR_STEPS[stepIndex];
    const isFirst = stepIndex === 0;
    const isLast = stepIndex === TOUR_STEPS.length - 1;
    const horse = getActiveHorse();

    showModal(`
      <div class="modal-header" style="margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="ai-feature-icon green" style="width:44px;height:44px;flex-shrink:0;">${icon(step.icon)}</div>
          <div>
            <span class="badge badge-hunter" style="margin-bottom:4px;">${escapeHtml(step.badge)}</span>
            <h2 style="font-size:1.25rem;line-height:1.2;">${escapeHtml(step.title)}</h2>
          </div>
        </div>
        <button type="button" class="icon-btn" id="tour-close-x" aria-label="Close tour">${icon('x')}</button>
      </div>

      <p style="font-size:0.93rem;color:var(--text);line-height:1.55;margin-bottom:14px;">
        ${escapeHtml(step.body)}
      </p>

      <div style="background:var(--bg);border:1px solid var(--border);border-radius:14px;padding:13px 15px;margin-bottom:16px;">
        <ul class="bullet-list" style="font-size:0.86rem;color:var(--text-muted);margin:0;">
          ${step.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
        </ul>
      </div>

      <!-- Progress dots -->
      <div style="display:flex;align-items:center;justify-content:center;gap:7px;margin-bottom:16px;">
        ${TOUR_STEPS.map(
          (_, idx) => `
          <button type="button" data-tour-dot="${idx}" aria-label="Go to step ${idx + 1}" style="width:${idx === stepIndex ? '24px' : '9px'};height:9px;border-radius:999px;border:none;padding:0;cursor:pointer;background:${idx === stepIndex ? 'var(--hunter)' : 'var(--border-strong)'};transition:all 0.15s ease;"></button>
        `
        ).join('')}
      </div>

      <div class="modal-footer" style="justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:0;">
        <div style="display:flex;gap:8px;">
          ${
            isFirst
              ? `<button type="button" class="btn btn-ghost btn-sm" id="tour-skip-btn">Skip Tour</button>`
              : `<button type="button" class="btn btn-secondary btn-sm" id="tour-prev-btn">${icon('chevronLeft')} Back</button>`
          }
          <button type="button" class="btn btn-ghost btn-sm" id="tour-jump-btn" style="color:var(--hunter);">${escapeHtml(step.navLabel)} →</button>
        </div>
        <div style="display:flex;gap:8px;">
          ${
            isLast
              ? `${
                  horse?.isSample || !horse
                    ? `<button type="button" class="btn btn-secondary btn-sm" id="tour-add-horse-btn">${icon('plus')} Add Your Horse</button>`
                    : ''
                }
                <button type="button" class="btn btn-primary" id="tour-done-btn">${icon('check')} Get Started</button>`
              : `<button type="button" class="btn btn-primary" id="tour-next-btn">Next ${icon('chevronRight')}</button>`
          }
        </div>
      </div>
    `);

    const el = container();
    const finishTour = () => {
      markTourSeen();
      closeModal();
    };

    el.querySelector('#tour-close-x')?.addEventListener('click', finishTour);
    el.querySelector('#tour-skip-btn')?.addEventListener('click', finishTour);
    el.querySelector('#tour-done-btn')?.addEventListener('click', finishTour);

    el.querySelector('#tour-prev-btn')?.addEventListener('click', () => {
      stepIndex = Math.max(0, stepIndex - 1);
      renderStep();
    });

    el.querySelector('#tour-next-btn')?.addEventListener('click', () => {
      stepIndex = Math.min(TOUR_STEPS.length - 1, stepIndex + 1);
      renderStep();
    });

    el.querySelectorAll('[data-tour-dot]').forEach((dot) => {
      dot.addEventListener('click', () => {
        stepIndex = Number(dot.dataset.tourDot);
        renderStep();
      });
    });

    el.querySelector('#tour-jump-btn')?.addEventListener('click', () => {
      markTourSeen();
      closeModal();
      app.navigate(step.navId);
    });

    el.querySelector('#tour-add-horse-btn')?.addEventListener('click', () => {
      markTourSeen();
      openHorseModal(null, app);
    });
  };

  markTourSeen();
  renderStep();
}

/**
 * PRIVACY POLICY, VETERINARY SAFETY DISCLAIMER & BETA INFO MODAL
 */
export function openPrivacySafetyModal() {
  showModal(`
    <div class="modal-header">
      <div style="display:flex;align-items:center;gap:12px;">
        <div class="pillar-icon" style="width:40px;height:40px;flex-shrink:0;">${icon('shield')}</div>
        <div>
          <h2 style="margin:0;">Privacy, Safety &amp; Beta Info</h2>
          <p style="font-size:0.82rem;color:var(--text-muted);margin-top:2px;">How EquiCare protects your records &amp; keeps horse-care guidance safe</p>
        </div>
      </div>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close">${icon('x')}</button>
    </div>

    <div style="display:flex;flex-direction:column;gap:12px;">
      <div class="care-guide-block">
        <div class="care-guide-label">Veterinary Safety Disclaimer</div>
        <p>EquiCare is an educational horse-care journal and decision-support tool — it is <strong>not a veterinary diagnosis</strong> and never replaces a qualified equine veterinarian. Always contact your vet promptly for emergencies (severe colic, eye injuries, heavy bleeding, suspected fractures, deep joint/tendon wounds, or sudden lameness).</p>
      </div>

      <div class="care-guide-block">
        <div class="care-guide-label">Your Data &amp; Privacy</div>
        <ul class="care-guide-list">
          <li><strong>You own your records:</strong> Export a JSON backup or delete any horse profile anytime in Settings &amp; Backup.</li>
          <li><strong>AI Transparency:</strong> When you ask EquiCare AI or run a photo/video check, only the relevant question, media, and your horse’s care summary are sent securely via the server to Google Gemini — your photos are never sold or shared with advertisers.</li>
          <li><strong>Offline First:</strong> All core schedules, check-ins, feed guides, and 59 health guides work without mobile reception.</li>
        </ul>
      </div>

      <div class="care-guide-block">
        <div class="care-guide-label">Beta Tester Tip — Install on Your Phone</div>
        <p>On <strong>iPhone (Safari)</strong> tap <strong>Share → Add to Home Screen</strong>. On <strong>Android (Chrome)</strong> tap <strong>⋮ → Add to Home screen</strong> so EquiCare opens full-screen like a native app.</p>
      </div>
    </div>

    <div class="modal-footer" style="flex-direction:row;justify-content:flex-end;margin-top:18px;">
      <button type="button" class="btn btn-primary" data-close-modal>Got it</button>
    </div>
  `);
}
