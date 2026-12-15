import { EQUINE_AILMENTS } from '../data/ailments.js';
import { icon } from '../icons.js';
import { askEquiCareAssistant, searchEquiCareOffline } from '../services/gemini.js';
import { getActiveHorse, getAIStatus, isStaticHosted } from '../services/storage.js';
import { escapeHtml } from '../utils/dates.js';

const chatByHorse = new Map();
let activeHorseScopeId = null;
let isSending = false;
let activeController = null;

function getChatMessages(horseId) {
  if (!chatByHorse.has(horseId)) {
    chatByHorse.set(horseId, []);
  }
  return chatByHorse.get(horseId);
}

function renderReplyText(text = '') {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br />');
}

export function renderAssistantView(container, app) {
  const horse = getActiveHorse();
  if (activeHorseScopeId && activeHorseScopeId !== horse.id) {
    if (activeController) {
      activeController.abort(new Error('Switched horse.'));
      activeController = null;
    }
    isSending = false;
  }
  activeHorseScopeId = horse.id;

  const aiStatus = getAIStatus();
  const useLiveAI = Boolean(aiStatus.configured && aiStatus.authorized);
  const messages = getChatMessages(horse.id);

  const starterQuestions = [
    `When are ${horse.name}’s next hooves, worming, teeth, and vaccines due?`,
    'What are normal horse vitals and how do I check a digital pulse?',
    'How much hay and feed does a 500 kg horse need each day?',
    'What are the urgent warning signs of colic or laminitis?',
  ];

  container.innerHTML = `
    <div style="max-width:820px;margin:0 auto;">
      <div class="page-header">
        <div>
          <h1 class="page-title">Ask EquiCare AI</h1>
          <p class="page-subtitle">Ask a question about <strong>${escapeHtml(horse.name)}</strong>’s care schedule, feeding, or horse health.</p>
        </div>
        <button type="button" class="badge ${useLiveAI ? 'badge-ok' : 'badge-neutral'}" id="assistant-status-pill" style="border:none;cursor:pointer;">
          ${icon('sparkles')} ${useLiveAI ? 'Gemini AI Connected' : 'Offline Guide Mode'}
        </button>
      </div>

      ${
        !useLiveAI
          ? isStaticHosted()
            ? `<div class="callout callout-info" style="margin-bottom:16px;font-size:0.84rem;align-items:center;">
                ${icon('sparkles')}
                <div style="flex:1;">
                  <strong>Built-In Guide Mode (${EQUINE_AILMENTS.length} NZ health &amp; feeding guides):</strong>
                  Ask about ${escapeHtml(horse.name)}’s upcoming care dates, normal vitals, feeding, or any equine ailment below. Live conversational AI is coming in the full app release!
                </div>
              </div>`
            : `<div class="callout callout-info" style="margin-bottom:16px;font-size:0.84rem;align-items:center;">
                ${icon('sparkles')}
                <div style="flex:1;">
                  <strong>Currently searching our ${EQUINE_AILMENTS.length} built-in offline guides.</strong>
                  Want custom, unique AI answers written specifically for each question? Connect a free Gemini key in Settings (takes ~1 minute).
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="assistant-open-settings">How to Connect AI</button>
              </div>`
          : ''
      }

      <div class="card chat-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:12px;border-bottom:1px solid var(--border);">
          <div style="font-weight:700;font-size:0.95rem;">
            Conversation for ${escapeHtml(horse.name)}
          </div>
          ${
            messages.length
              ? `<button type="button" class="btn btn-ghost btn-sm" id="clear-chat-btn">Clear Chat</button>`
              : ''
          }
        </div>

        <div class="chat-thread" id="chat-thread">
          ${
            messages.length
              ? messages
                  .map((m) => {
                    if (m.role === 'user') {
                      return `<div class="chat-bubble chat-user">${escapeHtml(m.text)}</div>`;
                    }
                    const links = (m.suggestedAilmentIds || [])
                      .map((id) => EQUINE_AILMENTS.find((a) => a.id === id))
                      .filter(Boolean);
                    return `
                      <div class="chat-bubble chat-ai">
                        <div class="chat-ai-body">${renderReplyText(m.text)}</div>
                        ${
                          m.usedSources?.length
                            ? `<div class="chat-sources">
                                ${m.usedSources.map((s) => `<span class="mini-tag">${escapeHtml(s)}</span>`).join('')}
                              </div>`
                            : ''
                        }
                        ${
                          links.length
                            ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                                ${links
                                  .map(
                                    (a) =>
                                      `<button type="button" class="btn btn-secondary btn-sm" data-open-ailment="${escapeHtml(a.id)}">Open ${escapeHtml(a.name)} →</button>`
                                  )
                                  .join('')}
                              </div>`
                            : ''
                        }
                      </div>
                    `;
                  })
                  .join('')
              : `<div class="chat-welcome">
                  <div class="dropzone-icon" style="margin:0 auto 10px;">${icon('sparkles')}</div>
                  <h3 style="font-size:1.1rem;margin-bottom:4px;">How can I help with ${escapeHtml(horse.name)} today?</h3>
                  <p style="font-size:0.84rem;color:var(--text-muted);max-width:440px;margin:0 auto 16px;">
                    Ask about symptoms, first aid, feeding, minerals, hoof care, or ${escapeHtml(horse.name)}’s upcoming schedule.
                  </p>
                  <div class="starter-chips">
                    ${starterQuestions
                      .map(
                        (q) =>
                          `<button type="button" class="zone-pill" data-starter-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`
                      )
                      .join('')}
                  </div>
                </div>`
          }
          ${
            isSending
              ? `<div class="chat-bubble chat-ai" style="display:inline-flex;align-items:center;gap:10px;">
                  <span class="spinner spinner-dark"></span>
                  <span>Checking ${escapeHtml(horse.name)}’s records &amp; equine guides...</span>
                </div>`
              : ''
          }
        </div>

        <form id="chat-form" class="chat-composer">
          <input
            id="chat-input"
            class="input"
            placeholder="Ask a question (e.g., my horse is coughing, selenium in NZ, when are hooves due)..."
            autocomplete="off"
            ${isSending ? 'disabled' : ''}
          />
          ${
            isSending
              ? `<button type="button" class="btn btn-danger-soft" id="cancel-chat-btn">Stop</button>`
              : `<button type="submit" class="btn btn-primary">${icon('sparkles')} Ask</button>`
          }
        </form>
      </div>
    </div>
  `;

  const thread = container.querySelector('#chat-thread');
  if (thread) thread.scrollTop = thread.scrollHeight;

  const sendQuestion = async (rawText) => {
    const text = String(rawText || '').trim();
    if (!text || isSending) return;
    const requestHorseId = horse.id;
    const list = getChatMessages(requestHorseId);
    list.push({ role: 'user', text });

    if (!useLiveAI) {
      const offline = searchEquiCareOffline({ message: text, horseId: requestHorseId });
      list.push({
        role: 'ai',
        text: offline.reply,
        usedSources: offline.usedSources,
        suggestedAilmentIds: offline.suggestedAilmentIds,
      });
      renderAssistantView(container, app);
      return;
    }

    const myController = new AbortController();
    activeController = myController;
    isSending = true;
    renderAssistantView(container, app);

    try {
      const res = await askEquiCareAssistant({
        message: text,
        chatHistory: list.slice(0, -1),
        horseId: requestHorseId,
        signal: myController.signal,
      });
      if (activeController === myController) {
        list.push({
          role: 'ai',
          text: res.reply,
          usedSources: res.usedSources,
          suggestedAilmentIds: res.suggestedAilmentIds,
        });
      }
    } catch (err) {
      if (activeController === myController && !myController.signal.aborted) {
        const offline = searchEquiCareOffline({ message: text, horseId: requestHorseId });
        list.push({
          role: 'ai',
          text: `*(Live AI unavailable: ${err.message} — showing built-in guide results instead)*\n\n${offline.reply}`,
          usedSources: offline.usedSources.length ? offline.usedSources : ['Built-In Horse Guide'],
          suggestedAilmentIds: offline.suggestedAilmentIds,
        });
      }
    } finally {
      if (activeController === myController) {
        isSending = false;
        activeController = null;
        if (app.getCurrentView() === 'assistant') {
          renderAssistantView(container, app);
        }
      }
    }
  };

  container.querySelector('#chat-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = container.querySelector('#chat-input');
    const val = input?.value || '';
    if (input) input.value = '';
    sendQuestion(val);
  });

  // Do NOT null activeController before abort() — let finally cleanly reset state!
  container.querySelector('#cancel-chat-btn')?.addEventListener('click', () => {
    if (activeController) {
      activeController.abort(new Error('Cancelled.'));
    }
  });

  container.querySelector('#clear-chat-btn')?.addEventListener('click', () => {
    chatByHorse.set(horse.id, []);
    renderAssistantView(container, app);
  });

  container.querySelectorAll('[data-starter-q]').forEach((btn) => {
    btn.addEventListener('click', () => sendQuestion(btn.dataset.starterQ));
  });

  container.querySelectorAll('[data-open-ailment]').forEach((btn) => {
    btn.addEventListener('click', () => app.openAilmentById(btn.dataset.openAilment));
  });

  container.querySelector('#assistant-open-settings')?.addEventListener('click', () => app.openSettingsModal());
  container.querySelector('#assistant-status-pill')?.addEventListener('click', () => app.openSettingsModal());
}

export function cleanupAssistantView() {
  if (activeController) {
    activeController.abort(new Error('Left Ask AI view.'));
    activeController = null;
  }
  isSending = false;
}
