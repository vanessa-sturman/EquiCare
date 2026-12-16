import {
  initModalBackdrop,
  openAppTourModal,
  openCareInfoModal,
  openCareModal,
  openCopyFallbackModal,
  openHorseModal,
  openPairingModal,
  openPrintableHealthReport,
  openPrivacySafetyModal,
  openSettingsModal,
  openTextVetModal,
  openWeeklyCheckinModal,
  shouldShowFirstTimeTour,
} from './components/modals.js';
import { icon } from './icons.js';
import {
  getActiveHorse,
  getAIStatus,
  getHubStatus,
  getOverdueCount,
  getState,
  initStorage,
  isStaticHosted,
  resetToSampleData,
  setActiveHorse,
  setStorageErrorHandler,
  subscribe,
} from './services/storage.js';
import { escapeHtml } from './utils/dates.js';
import { renderAilmentsLibrary, setSelectedAilment } from './views/ailments.js';
import { cleanupAssistantView, renderAssistantView } from './views/assistant.js';
import { getCareTab, renderCareTracker, setCareFilter, setCareTab } from './views/care.js';
import { renderDashboard } from './views/dashboard.js';
import { renderFeedView } from './views/feed.js';
import { cleanupGaitView, renderGaitAnalyzer, setPendingGaitReport } from './views/gait.js';
import { renderHerdOverview, resetHerdCalendarToToday } from './views/herd.js';
import { cleanupWoundView, renderWoundChecker, setPendingWoundReport } from './views/wounds.js';

const VALID_VIEWS = new Set(['dashboard', 'herd', 'assistant', 'care', 'feed', 'gait', 'wounds', 'ailments']);

const SIDEBAR_GROUPS = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard & Weather', icon: 'home', type: 'view', viewId: 'dashboard' },
      { id: 'herd', label: 'Calendar & Bulk Overview', icon: 'calendar', type: 'view', viewId: 'herd', showHerdOverdue: true },
    ],
  },
  {
    label: 'Care & Records',
    items: [
      { id: 'care-schedule', label: 'Care Schedule', icon: 'clipboard', type: 'care-tab', tab: 'schedule', showOverdue: true },
      { id: 'care-timeline', label: 'Full Health Timeline', icon: 'clock', type: 'care-tab', tab: 'timeline' },
      { id: 'weekly-checkin', label: 'Weekly Check-In', icon: 'heart', type: 'action', action: 'weekly-checkin' },
      { id: 'pdf-report', label: 'Print / PDF Vet Report', icon: 'download', type: 'action', action: 'pdf-report' },
    ],
  },
  {
    label: 'Health Checks',
    items: [
      { id: 'wounds', label: 'Symptom Checker', icon: 'stethoscope', type: 'view', viewId: 'wounds' },
      { id: 'gait', label: 'Gait & Movement Video', icon: 'video', type: 'view', viewId: 'gait' },
    ],
  },
  {
    label: 'Learn & AI',
    items: [
      { id: 'assistant', label: 'Ask EquiCare AI', icon: 'sparkles', type: 'view', viewId: 'assistant' },
      { id: 'feed', label: 'Feed & Nutrition', icon: 'wheat', type: 'view', viewId: 'feed' },
      { id: 'ailments', label: 'Ailments Library', icon: 'book', type: 'view', viewId: 'ailments' },
    ],
  },
];

function openSideDrawer() {
  document.getElementById('app-sidebar')?.classList.add('drawer-open');
  document.getElementById('drawer-backdrop')?.classList.remove('hidden');
}

function closeSideDrawer() {
  document.getElementById('app-sidebar')?.classList.remove('drawer-open');
  document.getElementById('drawer-backdrop')?.classList.add('hidden');
}

let currentView = 'dashboard';
let pairingPromptShown = false;

function toast(message, isError = false) {
  const host = document.getElementById('toast-container');
  if (!host) return;
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'toast-error' : ''}`;
  el.innerHTML = `${icon(isError ? 'alert' : 'check')} <span>${escapeHtml(message)}</span>`;
  host.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, isError ? 5200 : 3200);
}

function parseHash() {
  const raw = (window.location.hash || '').replace(/^#\/?/, '');
  if (!raw) return { view: 'dashboard', param: null };
  const [view, param] = raw.split('/');
  const valid = VALID_VIEWS.has(view) ? view : 'dashboard';
  let decoded = null;
  if (param) {
    try {
      decoded = decodeURIComponent(param);
    } catch {
      decoded = null;
    }
  }
  return { view: valid, param: decoded };
}

function setHash(view, param = null) {
  const nextHash = param ? `#${view}/${encodeURIComponent(param)}` : `#${view}`;
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
    return true;
  }
  return false;
}

const app = {
  getCurrentView() {
    return currentView;
  },
  navigate(viewId, param = null) {
    const valid = VALID_VIEWS.has(viewId) ? viewId : 'dashboard';
    if (currentView === 'gait' && valid !== 'gait') cleanupGaitView();
    if (currentView === 'wounds' && valid !== 'wounds') cleanupWoundView();
    if (currentView === 'assistant' && valid !== 'assistant') cleanupAssistantView();
    if (valid === 'herd') resetHerdCalendarToToday();
    if (valid !== 'ailments' || !param) setSelectedAilment(null);
    if (valid === 'ailments' && param) setSelectedAilment(param);
    currentView = valid;
    const hashChanged = setHash(valid, param);
    if (!hashChanged) {
      renderAll();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  openAilmentById(ailmentId) {
    setSelectedAilment(ailmentId);
    this.navigate('ailments', ailmentId);
  },
  openSavedCheck(nav, itemId) {
    if (nav === 'gait') {
      setPendingGaitReport(itemId);
      this.navigate('gait');
    } else if (nav === 'wounds') {
      setPendingWoundReport(itemId);
      this.navigate('wounds');
    }
  },
  openHorseModal(horse = null) {
    openHorseModal(horse, app);
  },
  openCareModal(initial = {}) {
    openCareModal(initial, app);
  },
  openCareInfoModal(categoryId) {
    openCareInfoModal(categoryId, app);
  },
  openSettingsModal() {
    openSettingsModal(app);
  },
  openCopyFallbackModal(title, text) {
    openCopyFallbackModal(title, text);
  },
  openTextVetModal(opts) {
    openTextVetModal(opts, app);
  },
  openWeeklyCheckinModal(horseId = null) {
    openWeeklyCheckinModal(app, horseId);
  },
  openHealthReport() {
    openPrintableHealthReport(app);
  },
  openAppTour() {
    openAppTourModal(app);
  },
  openPrivacySafety() {
    openPrivacySafetyModal(app);
  },
  openCareTimeline() {
    setCareTab('timeline');
    this.navigate('care');
  },
  openCareCategory(catId = 'all') {
    setCareTab('schedule');
    setCareFilter(catId);
    this.navigate('care');
  },
  refreshNav() {
    renderShell();
  },
  toast,
};

function renderShell() {
  const state = getState();
  const activeHorse = getActiveHorse();
  const overdueCount = activeHorse ? getOverdueCount(activeHorse.id) : 0;
  const totalHerdOverdue = (state.horses || []).reduce((acc, h) => acc + getOverdueCount(h.id), 0);
  const aiStatus = getAIStatus();
  const hubStatus = getHubStatus();

  if (hubStatus.needsPairing && !pairingPromptShown) {
    pairingPromptShown = true;
    openPairingModal(app);
  }

  // Persistent pairing banner so dismissing the modal never traps a phone in 401s
  const mainCol = document.querySelector('.main-column');
  let banner = document.getElementById('pairing-banner');
  if (hubStatus.needsPairing) {
    if (!banner && mainCol) {
      banner = document.createElement('div');
      banner.id = 'pairing-banner';
      banner.className = 'pairing-banner';
      banner.innerHTML = `
        <span><strong>Phone not paired:</strong> Enter the 6-digit PIN from your computer’s EquiCare window to sync records.</span>
        <button type="button" class="btn btn-primary btn-sm" id="reopen-pair-btn">Pair Phone</button>
      `;
      mainCol.prepend(banner);
      banner.querySelector('#reopen-pair-btn')?.addEventListener('click', () => openPairingModal(app));
    }
  } else if (banner) {
    banner.remove();
  }

  // Horse Switcher (Desktop)
  const sidebarSwitcher = document.getElementById('sidebar-horse-switcher');
  if (sidebarSwitcher) {
    if (state.horses.length && activeHorse) {
      sidebarSwitcher.innerHTML = `
        <div style="font-size:0.71rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-light);">Active Horse</div>
        <div class="horse-switcher-row">
          <select id="desktop-horse-select" class="horse-select" aria-label="Select horse">
            ${state.horses
              .map(
                (h) =>
                  `<option value="${escapeHtml(h.id)}" ${h.id === activeHorse.id ? 'selected' : ''}>${escapeHtml(h.name)}</option>`
              )
              .join('')}
          </select>
          <button type="button" class="horse-add-mini" id="desktop-add-horse-btn" title="Add another horse">
            ${icon('plus')}
          </button>
        </div>
      `;
      sidebarSwitcher.querySelector('#desktop-horse-select')?.addEventListener('change', (e) => {
        setActiveHorse(e.target.value);
        closeSideDrawer();
      });
    } else {
      sidebarSwitcher.innerHTML = `
        <div style="font-size:0.71rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-light);">Active Horse</div>
        <button type="button" class="btn btn-primary btn-sm" id="desktop-add-horse-btn" style="width:100%;justify-content:center;margin-top:4px;">
          ${icon('plus')} Add Your Horse
        </button>
      `;
    }
    sidebarSwitcher.querySelector('#desktop-add-horse-btn')?.addEventListener('click', () => {
      closeSideDrawer();
      app.openHorseModal();
    });
  }

  // Horse Switcher (Mobile Header — kept super clean now that full categorized drawer is 1 tap away!)
  const mobileSwitcher = document.getElementById('mobile-horse-switcher');
  if (mobileSwitcher) {
    mobileSwitcher.innerHTML = `
      <div style="display:flex;align-items:center;gap:6px;">
        ${
          state.horses.length && activeHorse
            ? `<select id="mobile-horse-select" class="horse-select" style="padding:5px 8px;font-size:0.82rem;max-width:136px;" aria-label="Select horse">
                ${state.horses
                  .map(
                    (h) =>
                      `<option value="${escapeHtml(h.id)}" ${h.id === activeHorse.id ? 'selected' : ''}>${escapeHtml(h.name)}</option>`
                  )
                  .join('')}
              </select>`
            : `<button type="button" class="btn btn-primary btn-sm" id="mobile-add-horse-empty" style="padding:5px 9px;font-size:0.76rem;">+ Horse</button>`
        }
      </div>
    `;
    mobileSwitcher.querySelector('#mobile-horse-select')?.addEventListener('change', (e) => {
      setActiveHorse(e.target.value);
    });
    mobileSwitcher.querySelector('#mobile-add-horse-empty')?.addEventListener('click', () => app.openHorseModal());
  }

  // Categorized Side Menu (Desktop Sidebar + Mobile Slide-Out Drawer)
  const sidebarNav = document.getElementById('sidebar-nav');
  if (sidebarNav) {
    const careTab = getCareTab();
    sidebarNav.innerHTML = SIDEBAR_GROUPS.map(
      (group) => `
      <div class="nav-group">
        <div class="nav-group-label">${escapeHtml(group.label)}</div>
        ${group.items
          .map((item) => {
            const isActive =
              (item.type === 'view' && currentView === item.viewId) ||
              (item.type === 'care-tab' && currentView === 'care' && careTab === item.tab);
            return `
              <button
                type="button"
                class="nav-item ${isActive ? 'active' : ''}"
                data-menu-type="${item.type}"
                data-menu-target="${escapeHtml(item.viewId || item.tab || item.action || '')}"
              >
                ${icon(item.icon)}
                <span>${escapeHtml(item.label)}</span>
                ${item.showOverdue && overdueCount > 0 ? `<span class="nav-badge">${overdueCount}</span>` : ''}
                ${item.showHerdOverdue && state.horses.length > 1 && totalHerdOverdue > 0 ? `<span class="nav-badge">${totalHerdOverdue}</span>` : ''}
              </button>
            `;
          })
          .join('')}
      </div>
    `
    ).join('');

    sidebarNav.querySelectorAll('[data-menu-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { menuType, menuTarget } = btn.dataset;
        closeSideDrawer();
        if (menuType === 'view') {
          app.navigate(menuTarget);
        } else if (menuType === 'care-tab') {
          if (menuTarget === 'schedule') setCareFilter('all');
          setCareTab(menuTarget);
          app.navigate('care');
        } else if (menuType === 'action') {
          if (menuTarget === 'weekly-checkin') app.openWeeklyCheckinModal();
          else if (menuTarget === 'pdf-report') app.openHealthReport();
        }
      });
    });
  }

  // Red overdue badge dot on mobile hamburger button
  const drawerDot = document.getElementById('drawer-overdue-dot');
  if (drawerDot) {
    drawerDot.classList.toggle('hidden', totalHerdOverdue <= 0);
  }

  // AI & Hub Status Pill
  const aiPill = document.getElementById('sidebar-ai-pill');
  if (aiPill) {
    const staticMode = isStaticHosted();
    aiPill.innerHTML = `
      <span class="status-dot ${aiStatus.configured || staticMode ? 'live' : 'demo'}"></span>
      <span>${
        aiStatus.configured
          ? 'Gemini AI Ready'
          : staticMode
          ? 'Beta · All Tools Ready'
          : 'Offline Tools • Add Key'
      }</span>
    `;
  }
}

function renderNoHorseGuard(root) {
  root.innerHTML = `
    <div class="card" style="text-align:center;padding:44px 24px;max-width:560px;margin:24px auto;">
      <div class="dropzone-icon" style="margin:0 auto 14px;">${icon('heart')}</div>
      <h2 style="font-size:1.3rem;margin-bottom:8px;">Add a Horse Profile First</h2>
      <p style="color:var(--text-muted);font-size:0.9rem;margin-bottom:20px;">
        Create a profile for your horse to track care schedules, health checks, gait videos, and tailored Q&amp;A.
      </p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" id="guard-add-horse">${icon('plus')} Add Your Horse</button>
        <button type="button" class="btn btn-secondary" id="guard-load-sample">Load Sample Horse (Willow)</button>
      </div>
    </div>
  `;
  root.querySelector('#guard-add-horse')?.addEventListener('click', () => app.openHorseModal());
  root.querySelector('#guard-load-sample')?.addEventListener('click', () => {
    resetToSampleData();
    toast('Sample horse (Willow) loaded.');
  });
}

function renderActiveView() {
  const root = document.getElementById('view-root');
  if (!root) return;

  const hasHorse = Boolean(getActiveHorse());
  if (!hasHorse && ['assistant', 'care', 'gait', 'wounds'].includes(currentView)) {
    renderNoHorseGuard(root);
    return;
  }

  switch (currentView) {
    case 'herd':
      renderHerdOverview(root, app);
      break;
    case 'assistant':
      renderAssistantView(root, app);
      break;
    case 'care':
      renderCareTracker(root, app);
      break;
    case 'feed':
      renderFeedView(root, app);
      break;
    case 'gait':
      renderGaitAnalyzer(root, app);
      break;
    case 'wounds':
      renderWoundChecker(root, app);
      break;
    case 'ailments':
      renderAilmentsLibrary(root, app);
      break;
    case 'dashboard':
    default:
      renderDashboard(root, app);
      break;
  }
}

function renderAll() {
  renderShell();
  renderActiveView();
}

function bootstrap() {
  initModalBackdrop();
  setStorageErrorHandler((msg) => toast(msg, true));

  // Inject static icon slots once
  document.querySelectorAll('.icon-slot[data-icon]').forEach((slot) => {
    slot.innerHTML = icon(slot.dataset.icon);
  });

  document.querySelectorAll('[data-action="open-settings"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeSideDrawer();
      app.openSettingsModal();
    });
  });
  document.querySelectorAll('[data-action="open-tour"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeSideDrawer();
      app.openAppTour();
    });
  });
  document.querySelectorAll('[data-action="open-privacy"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeSideDrawer();
      app.openPrivacySafety();
    });
  });

  document.getElementById('open-drawer-btn')?.addEventListener('click', openSideDrawer);
  document.getElementById('close-drawer-btn')?.addEventListener('click', closeSideDrawer);
  document.getElementById('drawer-backdrop')?.addEventListener('click', closeSideDrawer);
  document.getElementById('mobile-brand-home')?.addEventListener('click', () => {
    closeSideDrawer();
    app.navigate('dashboard');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSideDrawer();
  });

  // URL hash routing for browser/phone Back button support
  const applyFromHash = () => {
    const { view, param } = parseHash();
    if (currentView === 'gait' && view !== 'gait') cleanupGaitView();
    if (currentView === 'wounds' && view !== 'wounds') cleanupWoundView();
    if (currentView === 'assistant' && view !== 'assistant') cleanupAssistantView();
    if (view === 'herd') resetHerdCalendarToToday();
    currentView = view;
    setSelectedAilment(view === 'ailments' ? param : null);
    renderAll();
  };

  window.addEventListener('hashchange', applyFromHash);
  subscribe(renderAll);
  applyFromHash();

  // Wait for storage/hub init to settle before checking first-time tour (avoids racing Pairing PIN modal)
  initStorage().finally(() => {
    if (shouldShowFirstTimeTour()) {
      const modalOpen = !document.getElementById('modal-backdrop')?.classList.contains('hidden');
      if (!modalOpen && !getHubStatus().needsPairing) {
        app.openAppTour();
      }
    }
  });
}

bootstrap();
