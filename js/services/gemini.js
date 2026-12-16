import { EQUINE_AILMENTS } from '../data/ailments.js';
import { FEED_TYPES } from '../data/feedGuide.js';
import { SUPPLEMENTS_AND_NUTRIENTS } from '../data/nutritionSupplements.js';
import { dataUrlToInlinePart, inferVideoMimeType } from '../utils/video.js';
import {
  getAllActiveScheduledRecords,
  getBrowserGeminiKey,
  getClinicalContextForHorse,
  getHorseCareRecords,
  isStaticHosted,
  refreshAIStatus,
  setBrowserGeminiKey,
} from './storage.js';

const GEMINI_DIRECT_BASE = 'https://generativelanguage.googleapis.com';
const GEMINI_DIRECT_MODEL = 'gemini-3.5-flash-lite';

const VALID_AILMENT_IDS = new Set(EQUINE_AILMENTS.map((a) => a.id));

const STOPWORDS = new Set([
  'in', 'on', 'at', 'to', 'of', 'is', 'it', 'if', 'do', 'me', 'my', 'we', 'he', 'us',
  'or', 'an', 'as', 'by', 'so', 'up', 'no', 'am', 'be', 'hi', 'nz',
  'the', 'and', 'for', 'are', 'was', 'were', 'what', 'when', 'where', 'why', 'how',
  'can', 'could', 'should', 'would', 'will', 'does', 'did', 'has', 'have', 'had',
  'this', 'that', 'these', 'those', 'with', 'from', 'about', 'into', 'your', 'our',
  'horse', 'horses', 'equine', 'pony', 'ponies', 'mare', 'gelding', 'please', 'tell',
  'give', 'check', 'much', 'many', 'some', 'any', 'info', 'information', 'help',
  'need', 'want', 'know', 'best', 'good', 'bad', 'very', 'more', 'most', 'there',
  'their', 'they', 'them', 'then', 'than', 'also', 'just', 'like', 'look', 'get',
  'got', 'keep', 'make', 'take', 'come', 'going', 'been', 'being', 'you', 'not',
  'but', 'all', 'one', 'two', 'day', 'each', 'per', 'use', 'using', 'put', 'see',
  'signs', 'sign', 'symptom', 'symptoms', 'treat', 'treatment', 'cure', 'fix',
  'urgent', 'emergency', 'new', 'zealand',
]);

const STEM_MAP = {
  hooves: 'hoof',
  feet: 'hoof',
  foot: 'hoof',
  ulcers: 'ulcer',
  scabs: 'scab',
  crusts: 'scab',
  coughing: 'cough',
  coughs: 'cough',
  lumps: 'lump',
  bumps: 'lump',
  swellings: 'swelling',
  swollen: 'swelling',
  wounds: 'wound',
  cuts: 'cut',
  scrapes: 'wound',
  worms: 'worm',
  worming: 'worm',
  deworming: 'worm',
  drench: 'worm',
  vaccines: 'vaccine',
  vaccinations: 'vaccine',
  vaccination: 'vaccine',
  shots: 'vaccine',
  tendons: 'tendon',
  ligaments: 'ligament',
  joints: 'joint',
  limping: 'lame',
  limp: 'lame',
  lameness: 'lame',
  sore: 'pain',
  soreness: 'pain',
  teeth: 'dental',
  tooth: 'dental',
  floating: 'float',
  eating: 'feed',
  diet: 'feed',
  feeding: 'feed',
  poultices: 'poultice',
  poulticing: 'poultice',
  abscesses: 'abscess',
  sarcoids: 'sarcoid',
  melanomas: 'melanoma',
  splints: 'splint',
  tapeworms: 'tapeworm',
  botflies: 'botfly',
  bots: 'botfly',
  staggers: 'stagger',
  ryegrass: 'ryegrass',
  vitamins: 'vitamin',
  minerals: 'mineral',
  supplements: 'supplement',
  temperatures: 'temp',
  temperature: 'temp',
  fever: 'temp',
  vitals: 'vital',
};

export function tokenizeQuery(text = '') {
  const raw = String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  const out = new Set();
  for (const w of raw) {
    out.add(STEM_MAP[w] || w);
    if (w.endsWith('s') && w.length > 4) out.add(w.slice(0, -1));
  }
  return Array.from(out);
}

function hasWordMatch(haystack, token) {
  if (!haystack || !token) return false;
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}`, 'i').test(haystack);
}

function scoreAilment(ailment, tokens) {
  let score = 0;
  const name = ailment.name || '';
  const keywords = (ailment.keywords || []).join(' ');
  const symptoms = (ailment.symptoms || []).join(' ');
  const redFlags = (ailment.redFlags || []).join(' ');
  const body = `${ailment.summary || ''} ${(ailment.firstAid || []).join(' ')} ${(ailment.causes || []).join(' ')}`;

  for (const t of tokens) {
    if (hasWordMatch(name, t)) score += 15;
    if (hasWordMatch(keywords, t)) score += 6;
    if (hasWordMatch(symptoms, t) || hasWordMatch(redFlags, t)) score += 4;
    if (hasWordMatch(body, t)) score += 2;
  }
  return score;
}

function scoreFeed(feed, tokens) {
  let score = 0;
  const name = `${feed.name} ${feed.role}`;
  const body = `${feed.learnMore} ${feed.whenToFeed} ${feed.howMuch} ${feed.watchOut}`;
  for (const t of tokens) {
    if (hasWordMatch(name, t)) score += 8;
    if (hasWordMatch(body, t)) score += 2;
  }
  return score;
}

function scoreSupplement(supp, tokens) {
  let score = 0;
  const name = `${supp.name} ${supp.category}`;
  const body = `${supp.summary} ${supp.whatItDoes} ${supp.watchOut}`;
  for (const t of tokens) {
    if (hasWordMatch(name, t)) score += 9;
    if (hasWordMatch(body, t)) score += 2;
  }
  return score;
}

function parseJsonFromModelText(text = '') {
  const trimmed = String(text || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('AI response did not contain valid JSON.');
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

function asStringArray(val) {
  if (Array.isArray(val)) return val.map((v) => String(v ?? '').trim()).filter(Boolean);
  if (typeof val === 'string' && val.trim()) return [val.trim()];
  return [];
}

function cleanSentenceTail(str = '') {
  return String(str || '').trim().replace(/[.!?]+$/, '');
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 60000, externalSignal = null) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('Request timed out. Please try again.')), timeoutMs);

  const onExternalAbort = () => controller.abort(externalSignal?.reason || new Error('Cancelled by user.'));
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      throw new Error('Cancelled by user.');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg =
        typeof data?.error === 'string'
          ? data.error
          : data?.error?.message || `Server returned HTTP ${res.status}`;
      const err = new Error(errMsg);
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(controller.signal.reason?.message || 'Request cancelled or timed out.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
  }
}

async function deleteDirectGeminiFile(apiKey, fileName) {
  if (!apiKey || !fileName || !/^files\/[a-zA-Z0-9_-]{1,128}$/.test(fileName)) return;
  fetch(`${GEMINI_DIRECT_BASE}/v1beta/${fileName}`, {
    method: 'DELETE',
    headers: { 'x-goog-api-key': apiKey },
  }).catch(() => {});
}

async function callGeminiGenerate({ systemInstruction, parts, cleanupFileName = '' }, timeoutMs = 60000, signal = null) {
  if (!isStaticHosted()) {
    return fetchWithTimeout(
      '/api/gemini/generate',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction,
          parts,
          ...(cleanupFileName ? { cleanupFileName } : {}),
        }),
      },
      timeoutMs,
      signal
    );
  }

  const apiKey = getBrowserGeminiKey();
  if (!apiKey) {
    throw new Error('Please connect your free Gemini API key in Settings & Backup first.');
  }

  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.25,
      maxOutputTokens: 4096,
      responseMimeType: 'application/json',
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
    ],
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: String(systemInstruction) }] };
  }

  const endpoint = `${GEMINI_DIRECT_BASE}/v1beta/models/${GEMINI_DIRECT_MODEL}:generateContent`;
  const reqOpts = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(body),
  };

  try {
    let raw;
    try {
      raw = await fetchWithTimeout(endpoint, reqOpts, timeoutMs, signal);
    } catch (firstErr) {
      if ((firstErr?.status === 429 || firstErr?.status === 503) && !signal?.aborted) {
        await new Promise((r) => setTimeout(r, 1500));
        raw = await fetchWithTimeout(endpoint, reqOpts, timeoutMs, signal);
      } else {
        throw firstErr;
      }
    }

    const blockReason = raw?.promptFeedback?.blockReason;
    const candidates = raw?.candidates || [];
    const finishReason = candidates[0]?.finishReason;
    const text = (candidates[0]?.content?.parts || [])
      .filter((p) => p && !p.thought && p.text)
      .map((p) => p.text)
      .join('\n')
      .trim();

    if (blockReason || (!text && (finishReason === 'SAFETY' || finishReason === 'RECITATION'))) {
      throw new Error('Gemini safety filter blocked this request. Please try rephrasing or check the built-in guide.');
    }
    if (!text) {
      throw new Error(`Gemini returned an empty response (${finishReason || 'unknown'}). Please try again.`);
    }
    return { ok: true, text };
  } catch (err) {
    if (err?.status === 401 || err?.status === 403) {
      throw new Error('Gemini API key was rejected — open Settings & Backup and tap Test & Save Key.');
    }
    if (err?.status === 429) {
      throw new Error('Gemini free-tier rate limit reached — wait 10 seconds and try again.');
    }
    const msg = err?.message || 'Gemini request failed.';
    if (/failed to fetch|networkerror|load failed/i.test(msg)) {
      throw new Error('Could not reach Google Gemini from this browser — check your internet connection or try again.');
    }
    throw new Error(typeof msg === 'object' ? msg.message || 'Gemini request failed.' : msg);
  } finally {
    if (cleanupFileName) deleteDirectGeminiFile(apiKey, cleanupFileName);
  }
}

async function uploadVideoDirectToGemini(videoFile, mimeType, signal) {
  const apiKey = getBrowserGeminiKey();
  if (!apiKey) {
    throw new Error('Please connect your free Gemini API key in Settings & Backup first.');
  }
  const initRes = await fetch(`${GEMINI_DIRECT_BASE}/upload/v1beta/files`, {
    method: 'POST',
    headers: {
      'x-goog-api-key': apiKey,
      'X-Goog-Upload-Protocol': 'resumable',
      'X-Goog-Upload-Command': 'start',
      'X-Goog-Upload-Header-Content-Length': String(videoFile.size),
      'X-Goog-Upload-Header-Content-Type': mimeType,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ file: { display_name: (videoFile.name || 'gait-clip.mp4').slice(0, 60) } }),
    signal,
  });
  if (!initRes.ok) {
    throw new Error(`Could not start video upload (HTTP ${initRes.status}).`);
  }
  const uploadUrl = initRes.headers.get('X-Goog-Upload-URL') || initRes.headers.get('x-goog-upload-url');
  if (!uploadUrl) {
    throw new Error('Gemini did not return a video upload URL.');
  }
  const upRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize',
      'Content-Type': mimeType,
    },
    body: videoFile,
    signal,
  });
  if (!upRes.ok) {
    throw new Error(`Video upload failed (HTTP ${upRes.status}).`);
  }
  const info = await upRes.json().catch(() => ({}));
  const fileObj = info.file || info;
  const fileName = fileObj.name || '';
  let fileUri = fileObj.uri || '';
  let state = fileObj.state || 'ACTIVE';
  if (!fileUri) throw new Error('Gemini did not return a valid video URI.');

  const deadline = Date.now() + 90000;
  while (state === 'PROCESSING' && fileName && Date.now() < deadline) {
    if (signal?.aborted) {
      deleteDirectGeminiFile(apiKey, fileName);
      throw new Error('Cancelled by user.');
    }
    await new Promise((r) => setTimeout(r, 1500));
    const poll = await fetch(`${GEMINI_DIRECT_BASE}/v1beta/${fileName}`, {
      headers: { 'x-goog-api-key': apiKey },
      signal,
    });
    if (!poll.ok) {
      deleteDirectGeminiFile(apiKey, fileName);
      throw new Error(`Video processing check failed (HTTP ${poll.status}).`);
    }
    const pInfo = await poll.json().catch(() => ({}));
    state = pInfo.state || state;
    fileUri = pInfo.uri || fileUri;
    if (state === 'FAILED') {
      deleteDirectGeminiFile(apiKey, fileName);
      throw new Error('Gemini could not process this video format. Try MP4 (H.264).');
    }
  }
  if (state !== 'ACTIVE') {
    deleteDirectGeminiFile(apiKey, fileName);
    throw new Error('Video processing timed out. Try a shorter 5–12s clip.');
  }
  return { fileUri, fileName, mimeType };
}

export async function saveHostGeminiKey(apiKey) {
  if (isStaticHosted()) {
    const status = setBrowserGeminiKey(apiKey);
    return { ok: true, configured: status.configured, keyPreview: status.keyPreview };
  }
  const data = await fetchWithTimeout(
    '/api/ai/config',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey }),
    },
    15000
  );
  await refreshAIStatus();
  return data;
}

export async function testHostGeminiConnection(apiKey = '') {
  if (isStaticHosted()) {
    const cleanedInput = String(apiKey || '')
      .trim()
      .replace(/^["'`]+|["'`,;\s]+$/g, '')
      .trim();
    const candidate = cleanedInput || getBrowserGeminiKey();
    if (!candidate) {
      throw new Error('Please paste your Gemini API key first.');
    }
    const res = await fetch(`${GEMINI_DIRECT_BASE}/v1beta/models/${GEMINI_DIRECT_MODEL}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': candidate,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Reply with {"ok":true}' }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    });
    const raw = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(raw?.error?.message || `Gemini returned HTTP ${res.status}`);
    }
    if (apiKey) setBrowserGeminiKey(candidate);
    const st = await refreshAIStatus();
    return { ok: true, configured: st.configured, keyPreview: st.keyPreview };
  }
  const data = await fetchWithTimeout(
    '/api/ai/test',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, saveOnSuccess: Boolean(apiKey) }),
    },
    25000
  );
  await refreshAIStatus();
  return data;
}

/**
 * Proportionate, down-to-earth Red-Flag Safety Evaluator for Symptom & Issue Checker.
 * Separates genuine emergencies (eyes, heavy bleeding, deep joint/tendon punctures, lameness/fever)
 * from minor surface grazes or calm bumps that just need sensible home care & monitoring.
 */
export function isEyeIssueType(issueType = '') {
  return (
    issueType === 'Eye Issue' ||
    issueType === 'Eye / Face Issue' ||
    issueType === 'Eye / Facial Issue'
  );
}

export function evaluateWoundRedFlags(intake = {}) {
  const signs = Array.isArray(intake.signs) ? intake.signs : [];
  const location = String(intake.location || '');
  const issueType = String(intake.issueType || '');
  const isJointZone = /knee|hock|fetlock|joint/i.test(location);
  const isTendonZone = /tendon/i.test(location);
  const reasons = [];
  const watchNotes = [];

  const isEyeIssue = isEyeIssueType(issueType);
  const isCutIssue = issueType === 'Cut / Scrape / Wound' || issueType === 'Open Wound / Cut';
  const isLumpIssue = issueType === 'Lump / Swelling / Bump' || issueType === 'Lump / Swelling';
  const isHoofLegIssue = issueType === 'Hoof / Lower Leg Issue';

  const qc = intake.quickChecks || {};
  const hasDeepJointSign =
    qc.surfaceOnly === 'no' ||
    signs.includes('Deep/gaping cut or leaking sticky joint fluid') ||
    signs.includes('Near a joint or tendon sheath');
  const hasHeavyBleeding =
    qc.noHeavyBleeding === 'no' ||
    signs.includes('Heavy or nonstop bleeding') ||
    signs.includes('Active bleeding');
  const hasLameOrFever =
    qc.weightBearing === 'no' ||
    signs.includes('Horse is lame or has a fever (>38.5°C / 101.5°F)');
  const hasOffFeedOrDull = qc.brightAndEating === 'no';
  const hasPus =
    signs.includes('Pus, oozing, or foul odour') || signs.includes('Pus, oozing, or foul odor');
  const hasRapidGrowth = signs.includes('Growing rapidly');
  const hasHeatOrPain = signs.includes('Heat or warmth') || signs.includes('Pain on touch');

  if (isEyeIssue) {
    reasons.push('Eye injury or irritation — horse eyes can worsen fast, so a quick vet stain check is always worthwhile');
  }
  if (hasDeepJointSign) {
    reasons.push('Deep/gaping wound or sticky joint/tendon fluid — needs a vet check to rule out joint or tendon-sheath infection');
  }
  if (hasHeavyBleeding) {
    reasons.push('Heavy or nonstop bleeding — apply firm clean pressure and call your vet');
  }
  if (hasLameOrFever) {
    reasons.push('Not weight-bearing comfortably, lame, or has a fever — get your vet to check for deeper injury or infection');
  }
  if (hasOffFeedOrDull) {
    reasons.push('Horse seems dull, uncomfortable, or off their feed — check resting temperature/pulse and contact your vet');
  }
  if (hasPus) {
    reasons.push('Pus, oozing, or foul smell — likely infected and needs vet advice');
  }
  if (hasRapidGrowth) {
    reasons.push('Swelling or lump growing rapidly — best checked by your vet promptly');
  }

  // Measured, down-to-earth location awareness (no alarmist emergency for tiny surface grazes!)
  if (isTendonZone && (isLumpIssue || isHoofLegIssue) && hasHeatOrPain) {
    reasons.push(`Warm or tender swelling along the tendons (${location}) — rest your horse and book a vet check/ultrasound`);
  } else if (isTendonZone && (isCutIssue || isLumpIssue || isHoofLegIssue)) {
    watchNotes.push(
      `Location heads-up (${location}): tendons sit close to the skin. A tiny surface scrape with no swelling or lameness can usually be rinsed and watched closely, but call your vet if it’s deep, puffy, warm, or makes them sore.`
    );
  } else if (isJointZone && (isCutIssue || isHoofLegIssue)) {
    watchNotes.push(
      `Location heads-up (${location}): joints have little padding. Shallow grazes that don’t swell or ooze sticky fluid are usually fine to clean and monitor, while deep cuts over a joint need a vet.`
    );
  }

  const isEmergency = isEyeIssue || hasDeepJointSign || hasHeavyBleeding || hasLameOrFever || hasOffFeedOrDull;
  const hasRedFlag = reasons.length > 0;

  return {
    hasRedFlag,
    isEmergency,
    isTendonZone,
    isJointZone,
    reasons,
    watchNotes,
  };
}

/**
 * VIDEO GAIT & LAMENESS SCREENING
 * Uses Gemini Resumable Files API + structured videoMetadata (5–8 FPS across the trimmed trot window!)
 * so Gemini actually sees trot stride cycles instead of a 1-FPS slideshow.
 */
export async function analyzeGaitVideo({ videoFile, trimWindow = null, context, horseId, signal = null, onStage = null }) {
  if (!videoFile) {
    throw new Error('Please upload a movement video first.');
  }
  const mimeType = inferVideoMimeType(videoFile);
  if (!mimeType) {
    throw new Error('Unsupported video format. Please upload an MP4, MOV, or WebM clip.');
  }

  const clinical = getClinicalContextForHorse(horseId);
  const horse = clinical.horse;

  if (onStage) onStage('Uploading video to Gemini Files API...');
  const uploaded = isStaticHosted()
    ? await uploadVideoDirectToGemini(videoFile, mimeType, signal)
    : await fetchWithTimeout(
        '/api/gemini/upload-video',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-Video-Mime-Type': mimeType,
            'X-Video-Name': encodeURIComponent((videoFile.name || 'gait-clip.mp4').slice(0, 60)),
          },
          body: videoFile,
        },
        180000,
        signal
      );

  // Compute structured videoMetadata: high FPS (5–6 FPS) on focused trot window (capped ~72 frames)
  const startSec = trimWindow && Number.isFinite(trimWindow.start) ? Math.max(0, Math.floor(trimWindow.start)) : 0;
  const rawEnd = trimWindow && Number.isFinite(trimWindow.end) && trimWindow.end > startSec ? Math.ceil(trimWindow.end) : startSec + 12;
  const endSec = Math.min(rawEnd, startSec + 12); // max 12s high-FPS window
  const spanSec = Math.max(1, endSec - startSec);
  const fps = spanSec <= 10 ? 6 : 5;

  const videoPart = {
    fileData: { mimeType: uploaded.mimeType, fileUri: uploaded.fileUri },
    videoMetadata: {
      startOffset: `${startSec}s`,
      endOffset: `${endSec}s`,
      fps,
    },
  };

  if (onStage) onStage(`Screening trot window (${startSec}s–${endSec}s at ${fps} FPS)...`);

  const farrierContext = clinical.farrierRec
    ? `Last farrier/hoof work: ${clinical.farrierRec.title} on ${clinical.farrierRec.date} (${clinical.farrierDaysAgo} days ago). Notes: ${clinical.farrierRec.notes || 'none'}.`
    : 'No recent farrier/hoof date recorded.';

  const rhythmNote = context?.rhythmSymmetry
    ? `Owner slow-motion tap timing measurement (timing only): ${context.rhythmSymmetry.summary}.`
    : '';

  const prompt = `Review this horse movement video sampled at ${fps} FPS (${startSec}s to ${endSec}s) and provide objective, plain-English AI-assisted movement observations (NOT a veterinary lameness diagnosis or numeric lameness grade).

Horse Profile:
- Name: ${horse.name}, Breed: ${horse.breed || 'Unknown'}, Age: ${horse.age || 'Unknown'}
- ${farrierContext}
${clinical.baselineGait ? `- Prior video check: ${clinical.baselineGait.result.observationLabel || clinical.baselineGait.result.summaryTitle}.` : ''}

Movement Context:
- Gait & angle: ${context.gait || 'Not specified'}
- Surface: ${context.surface || 'Not specified'}
- Owner notes: ${context.notes || 'None'}
- ${rhythmNote}

CRITICAL OBJECTIVITY RULES:
1. Evaluate ONLY what is visibly clear in the video frames — do NOT assume unevenness just because the owner wrote a concern.
2. Phone videos vary by angle, surface, speed, and handler — NEVER output a clinical lameness diagnosis or numeric AAEP grade.
3. Look for: forelimb head nod ("down on sound, up on sore"), hindlimb hip hike / pelvic asymmetry, stride-length asymmetry, toe dragging, or stiffness.
4. If fewer than 3 steady trot strides are clearly visible, or lighting/distance/angle prevents reading head/hip motion, set "observationLevel": "unclear", "videoQuality": "limited" or "unusable", "confidence": "Low", and "suspectedLimb": "Unclear from angle".

Return STRICT JSON:
{
  "videoQuality": "good | limited | unusable",
  "stridesObserved": 4,
  "summaryTitle": "Short clear observational headline",
  "observationLevel": "even | subtle | clear | unclear",
  "observationLabel": "No clear unevenness seen | Subtle unevenness — worth watching | Clear unevenness — book a vet check | Clip unclear — try refilming",
  "confidence": "Low | Moderate | High",
  "suspectedLimb": "None obvious | Left Fore | Right Fore | Left Hind | Right Hind | Bilateral / Multiple | Unclear from angle",
  "urgency": "routine | vet-soon | urgent",
  "urgencyLabel": "Routine Monitoring | Schedule Vet Check | Prompt Vet Evaluation",
  "observations": ["3 to 5 specific visual movement observations in plain English"],
  "possibleCauses": ["2 to 4 common possibilities to discuss with a vet or farrier"],
  "nextSteps": ["3 to 5 practical, safe checks (digital pulse, hoof heat, pick hooves, rest)"],
  "filmingFeedback": "One helpful tip on filming angle/lighting for your vet",
  "vetNote": "Concise 2-sentence summary ready to text/call a vet"
}`;

  const resp = await callGeminiGenerate(
    {
      systemInstruction:
        'You are an objective equine movement observation assistant for everyday horse owners. Use plain English, never give a veterinary diagnosis or numeric AAEP lameness grade, and be strictly honest whenever video angle, surface, or lighting limits certainty.',
      parts: [videoPart, { text: prompt }],
      cleanupFileName: uploaded.fileName,
    },
    120000,
    signal
  );

  const raw = parseJsonFromModelText(resp.text);
  const validLevels = ['even', 'subtle', 'clear', 'unclear'];
  let observationLevel = validLevels.includes(raw.observationLevel) ? raw.observationLevel : 'unclear';
  if (raw.videoQuality === 'unusable') observationLevel = 'unclear';

  const labelMap = {
    even: 'No clear unevenness seen',
    subtle: 'Subtle unevenness — worth watching',
    clear: 'Clear unevenness — book a vet check',
    unclear: 'Clip unclear — try refilming',
  };
  const observationLabel = labelMap[observationLevel];

  let urgency = ['routine', 'vet-soon', 'urgent'].includes(raw.urgency) ? raw.urgency : 'routine';
  let urgencyLabel = String(raw.urgencyLabel || 'Routine Monitoring');
  let safetyOverrideReason = '';

  if (observationLevel === 'clear' && urgency === 'routine') {
    urgency = 'vet-soon';
    urgencyLabel = 'Schedule Vet Check';
    safetyOverrideReason = 'Clear movement unevenness was observed — rest your horse and arrange a vet or farrier exam.';
  }

  return {
    mode: 'gemini',
    videoQuality: String(raw.videoQuality || 'good'),
    stridesObserved: Number(raw.stridesObserved || 0),
    summaryTitle: String(raw.summaryTitle || observationLabel),
    observationLevel,
    observationLabel,
    aaepGrade: null,
    aaepLabel: '',
    confidence: String(raw.confidence || 'Moderate'),
    suspectedLimb: String(raw.suspectedLimb || 'Unclear from angle'),
    urgency,
    urgencyLabel,
    observations: asStringArray(raw.observations),
    possibleCauses: asStringArray(raw.possibleCauses),
    nextSteps: asStringArray(raw.nextSteps),
    filmingFeedback: String(raw.filmingFeedback || ''),
    vetNote: cleanSentenceTail(raw.vetNote) ? `${cleanSentenceTail(raw.vetNote)}.` : '',
    safetyOverrideReason,
  };
}

/**
 * LUMP & WOUND PHOTO ASSESSMENT (Gemini Vision with Context Fusion & Tendon/Eye/Joint Safety Floor)
 */
export async function analyzeWoundOrLump({
  imageDataUrl,
  previousMediaUrl = '',
  intake,
  horseId,
  signal = null,
}) {
  const clinical = getClinicalContextForHorse(horseId);
  const horse = clinical.horse;
  const redFlags = evaluateWoundRedFlags(intake);

  const parts = [];
  let hasPriorPhotoPart = false;
  if (previousMediaUrl) {
    if (previousMediaUrl.startsWith('/media/')) {
      parts.push({ localMediaUrl: previousMediaUrl });
      hasPriorPhotoPart = true;
    } else if (previousMediaUrl.startsWith('data:image/')) {
      const prevPart = dataUrlToInlinePart(previousMediaUrl, 'image/jpeg');
      if (prevPart) {
        parts.push(prevPart);
        hasPriorPhotoPart = true;
      }
    }
  }
  if (imageDataUrl) {
    const imgPart = dataUrlToInlinePart(imageDataUrl, 'image/jpeg');
    if (!imgPart) throw new Error('Could not encode uploaded photo for AI vision.');
    parts.push(imgPart);
  } else {
    throw new Error('Upload a photo to run Gemini Vision, or run the built-in red-flag checklist.');
  }

  const validIdsList = JSON.stringify(Array.from(VALID_AILMENT_IDS));
  const tendonHint = redFlags.isTendonZone
    ? '- TENDON ZONE SELECTED: Explicitly evaluate for bowed palmar contour, localized tendon-sheath swelling, dropped fetlock posture, or deep laceration; link "tendon-strain", "ligament-injuries", or "puncture-wound" as appropriate.'
    : '';

  const qc = intake.quickChecks || {};
  const qcLines = [
    qc.weightBearing === 'yes' ? 'Standing & walking comfortably' : qc.weightBearing === 'no' ? 'Not weight-bearing / limping' : '',
    qc.brightAndEating === 'yes' ? 'Bright, alert & eating normally' : qc.brightAndEating === 'no' ? 'Dull / off feed' : '',
    qc.noHeavyBleeding === 'yes' ? 'No heavy bleeding' : qc.noHeavyBleeding === 'no' ? 'Heavy or nonstop bleeding' : '',
    qc.surfaceOnly === 'yes' ? 'No deep cut or sticky joint fluid' : qc.surfaceOnly === 'no' ? 'Deep cut or sticky fluid noted' : '',
  ].filter(Boolean);

  const prompt = `Evaluate this horse lump, skin lesion, or wound photo and provide safe barn triage guidance in plain English.
${hasPriorPhotoPart ? 'TWO PHOTOS PROVIDED: The FIRST photo is a previous historical photo; the SECOND photo is TODAY. Explicitly comment on whether it looks improved, unchanged, or worsening.' : ''}

Horse Context:
- Name: ${horse.name} | Breed: ${horse.breed || 'Unknown'} | Age: ${horse.age || 'Unknown'} | Color: ${horse.color || 'Unknown'}${clinical.isGreyHorse ? ' (Grey coat — elevated melanoma risk)' : ''}
- Tetanus vaccination: ${clinical.tetanusDetail}
${clinical.vitalsRec ? `- Last logged vitals (${clinical.vitalsRec.date}): ${clinical.vitalsRec.notes}` : ''}

Owner Intake:
- Issue Type: ${intake.issueType}
- Body Location: ${intake.location}
- Quick Safety Checks: ${qcLines.length ? qcLines.join('; ') : 'Not answered'}
- Clinical Signs Checked: ${intake.signs?.length ? intake.signs.join(', ') : 'None checked'}
- Owner Notes: ${intake.description || 'None provided'}
${redFlags.hasRedFlag ? `- HIGH-RISK RED FLAGS DETECTED: ${redFlags.reasons.join('; ')}` : ''}
${tendonHint}

Valid encyclopedia IDs for "relatedAilmentId": ${validIdsList}

Return STRICT JSON:
{
  "headline": "Clear plain-English summary title",
  "urgency": "routine | vet-soon | emergency",
  "urgencyLabel": "Home Care & Monitor | Schedule Vet Visit (24–48h) | Veterinary Emergency — Call Vet Now",
  "visualFindings": "2–3 plain-English sentences describing what is visible in the photo(s)",
  "possibleConditions": [
    {
      "name": "Condition name",
      "likelihood": "Most Likely | Possible | Rule Out",
      "reason": "1–2 sentence explanation",
      "relatedAilmentId": "exact matching id from valid list or empty string"
    }
  ],
  "safeFirstAid": ["3 to 5 safe, plain-English first-aid steps"],
  "avoidDoing": ["2 to 4 harmful barn mistakes to avoid"],
  "monitoringPlan": ["3 to 4 clear barn checks & 24–72 hour monitoring steps"],
  "vetBrief": "Concise 2–3 sentence summary ready to text/call a vet"
}`;

  parts.push({ text: prompt });

  const resp = await callGeminiGenerate(
    {
      systemInstruction:
        'You are a calm, practical, down-to-earth equine vet nurse helping everyday horse owners. Never replace a vet, and always flag genuine emergencies (eyes, heavy bleeding, deep joint/tendon wounds, lameness/fever), but do NOT panic or catastrophize minor surface scratches, mild rubs, or small calm bumps—reassure the owner with sensible home care when appropriate.',
      parts,
    },
    75000,
    signal
  );

  const raw = parseJsonFromModelText(resp.text);
  return applyWoundSafetyFloor(normalizeWoundResult(raw, 'gemini'), intake, clinical, redFlags);
}

function normalizeWoundResult(raw, mode) {
  const possibleConditions = (Array.isArray(raw.possibleConditions) ? raw.possibleConditions : [])
    .filter((c) => c && typeof c === 'object')
    .map((c) => {
      const id = String(c.relatedAilmentId || '').trim();
      return {
        name: String(c.name || 'Possible condition'),
        likelihood: String(c.likelihood || 'Possible'),
        reason: String(c.reason || ''),
        relatedAilmentId: VALID_AILMENT_IDS.has(id) ? id : '',
      };
    });

  return {
    mode,
    headline: String(raw.headline || 'Symptom & Issue Check'),
    urgency: ['routine', 'vet-soon', 'emergency'].includes(raw.urgency) ? raw.urgency : 'vet-soon',
    urgencyLabel: String(raw.urgencyLabel || 'Vet Review Recommended'),
    visualFindings: String(raw.visualFindings || ''),
    possibleConditions,
    safeFirstAid: asStringArray(raw.safeFirstAid),
    avoidDoing: asStringArray(raw.avoidDoing),
    monitoringPlan: [
      ...asStringArray(raw.targetedBarnChecks),
      ...asStringArray(raw.monitoringPlan),
    ].slice(0, 6),
    targetedBarnChecks: [],
    vetBrief: cleanSentenceTail(raw.vetBrief) ? `${cleanSentenceTail(raw.vetBrief)}.` : '',
    safetyOverrideReason: '',
  };
}

function applyWoundSafetyFloor(result, intake, clinical, redFlags) {
  const out = { ...result };

  if (redFlags.isEmergency && out.urgency !== 'emergency') {
    out.urgency = 'emergency';
    out.urgencyLabel = 'Call Vet Today';
    out.safetyOverrideReason = `Flagged for same-day vet advice because of: ${redFlags.reasons.join('; ')}.`;
  } else if (redFlags.hasRedFlag && out.urgency === 'routine') {
    out.urgency = 'vet-soon';
    out.urgencyLabel = 'Vet Check Advised (24–48h)';
    out.safetyOverrideReason = `Worth booking a vet check because of: ${redFlags.reasons.join('; ')}.`;
  }

  const isEyeIssue = isEyeIssueType(intake.issueType);
  const isCutIssue = intake.issueType === 'Cut / Scrape / Wound' || intake.issueType === 'Open Wound / Cut';
  const isLumpIssue = intake.issueType === 'Lump / Swelling / Bump' || intake.issueType === 'Lump / Swelling';

  if (isEyeIssue) {
    if (!out.avoidDoing.some((a) => /steroid|ointment|chlorhexidine/i.test(a))) {
      out.avoidDoing.unshift(
        'Avoid putting leftover ointments, steroid creams, or antiseptics (like chlorhexidine) near or into an eye until your vet checks it.'
      );
    }
  }

  if (redFlags.isTendonZone && (redFlags.hasRedFlag || isLumpIssue)) {
    if (isLumpIssue || intake.issueType === 'Hoof / Lower Leg Issue') {
      if (!out.avoidDoing.some((a) => /ride|lunge|bute|painkiller/i.test(a))) {
        out.avoidDoing.unshift(
          'Hold off on riding or lunging until you’re sure the tendon isn’t strained, and check with your vet before giving Bute so you don’t mask soreness.'
        );
      }
    } else if (isCutIssue) {
      if (!out.avoidDoing.some((a) => /peroxide|tendon-sheath|dropped fetlock/i.test(a))) {
        out.avoidDoing.unshift(
          'Skip harsh chemicals like hydrogen peroxide or undiluted iodine — stick to gentle saline and watch for any sticky yellow fluid or swelling.'
        );
      }
    }
  }

  const qc = intake.quickChecks || {};
  const isBreakInSkin =
    isCutIssue ||
    intake.issueType === 'Hoof / Lower Leg Issue' ||
    qc.noHeavyBleeding === 'no' ||
    qc.surfaceOnly === 'no' ||
    (intake.signs || []).some((s) => /bleeding|deep\/gaping|joint fluid/i.test(s));

  if (isBreakInSkin && clinical.tetanusStatus !== 'current') {
    const tetMsg =
      clinical.tetanusStatus === 'overdue'
        ? `Tetanus check: ${clinical.horse.name}’s Tetanus booster looks overdue (${clinical.tetanusDetail}) — mention this to your vet if the skin is broken.`
        : `Tetanus check: No Tetanus date is logged for ${clinical.horse.name} yet — double-check their vaccination record if the cut broke the skin.`;
    out.safeFirstAid = [tetMsg, ...out.safeFirstAid];
  }

  return out;
}

/**
 * BUILT-IN DOWN-TO-EARTH FIRST-AID & SYMPTOM CHECKLIST (when Gemini key is not connected)
 */
export function buildOfflineSymptomTriage({ intake, horseId, hasPhoto = false }) {
  const clinical = getClinicalContextForHorse(horseId);
  const horse = clinical.horse;
  const redFlags = evaluateWoundRedFlags(intake);
  const loc = intake.location || 'Unspecified location';
  const type = intake.issueType || 'General issue';

  const isEye = isEyeIssueType(type);
  const isCut = type === 'Cut / Scrape / Wound' || type === 'Open Wound / Cut';
  const isLump = type === 'Lump / Swelling / Bump' || type === 'Lump / Swelling';
  const isSkin = type === 'Skin / Scabs / Hair Loss' || type === 'Skin Scabs / Hair Loss';
  const isHoofLeg = type === 'Hoof / Lower Leg Issue';

  const candidates = [];
  const addAilment = (id, likelihood, reason) => {
    const item = EQUINE_AILMENTS.find((a) => a.id === id);
    if (item && !candidates.some((c) => c.relatedAilmentId === id)) {
      candidates.push({ name: item.name, likelihood, reason, relatedAilmentId: id });
    }
  };

  const qc = intake.quickChecks || {};
  const quickCheckFlags = [
    qc.weightBearing === 'no' ? 'Not weight-bearing comfortably / limping' : '',
    qc.brightAndEating === 'no' ? 'Dull or off feed' : '',
    qc.noHeavyBleeding === 'no' ? 'Heavy or nonstop bleeding' : '',
    qc.surfaceOnly === 'no' ? 'Deep cut or leaking sticky joint/tendon fluid' : '',
  ].filter(Boolean);

  if (isEye) {
    addAilment('corneal-ulcer', 'Check First', 'Eye scratches can look mild at first; a quick vet stain test takes the guesswork out.');
  } else if (redFlags.isTendonZone) {
    if (isCut) {
      addAilment('proud-flesh', 'Watch During Healing', 'Lower-leg scrapes are prone to bumpy pink proud flesh while healing — keeping them clean and calm helps.');
      if (redFlags.hasRedFlag) {
        addAilment('puncture-wound', 'Rule Out First', 'Deeper cuts over tendons need a vet to make sure the tendon sheath wasn’t nicked.');
      }
      addAilment('tendon-strain', 'Check Underneath', 'Worth checking for extra heat or swelling behind the cannon bone over the next 24 hours.');
    } else if (isLump || isHoofLeg) {
      addAilment('tendon-strain', 'Common Cause', 'Warmth or puffiness down the back of the lower leg can signal a tendon strain or knock.');
      addAilment('ligament-injuries', 'Also Consider', 'Deep swelling right behind the cannon bone can involve the suspensory or check ligament.');
      if (redFlags.hasRedFlag) {
        addAilment('cellulitis', 'Also Rule Out', 'Fast-spreading hot leg swelling with pain or fever can indicate cellulitis.');
      }
    } else if (isSkin) {
      addAilment('mud-fever', 'Common Here', 'Crusty lower-leg scabs often come from damp paddocks or boot rubs.');
    }
  } else {
    if (redFlags.isEmergency) {
      if (redFlags.isJointZone || qc.surfaceOnly === 'no' || (intake.signs || []).some((s) => /joint|tendon/i.test(s))) {
        addAilment('puncture-wound', 'Rule Out First', 'Deep cuts near a joint need a vet check to make sure the joint capsule is intact.');
      }
      if (qc.weightBearing === 'no' || qc.brightAndEating === 'no' || (intake.signs || []).includes('Horse is lame or has a fever (>38.5°C / 101.5°F)')) {
        addAilment('cellulitis', 'Rule Out First', 'Heat, spreading swelling, lameness, or being off feed can point toward a deeper infection.');
      }
    }
    if (isSkin) {
      if (/pastern|hoof|fetlock|lower leg|tendon/i.test(loc)) {
        addAilment('mud-fever', 'Common Here', 'Crusty scabs on the lower leg or pastern are very commonly mud fever.');
      } else {
        addAilment('rain-scald', 'Common Here', 'Tufted scabs along the back, neck, or rump often match rain scald.');
      }
      addAilment('ringworm', 'Also Consider', 'Round flaky bald patches can be ringworm (wash brushes/rugs so it doesn’t spread).');
    }
    if (isLump) {
      addAilment('hives', 'Common & Often Mild', 'Sudden soft raised bumps or bug-bite lumps often settle down on their own.');
      addAilment('sarcoids', 'Common Skin Lump', 'Firm persistent skin lumps are worth showing your vet at a routine visit before putting creams on them.');
      if (clinical.isGreyHorse) {
        addAilment('melanoma', 'Common in Greys', 'Grey horses often get slow-growing dark lumps under the skin—track size with photos.');
      }
    }
    if (isCut) {
      if (redFlags.hasRedFlag) {
        addAilment('puncture-wound', 'Check Depth', 'Worth having your vet assess depth and whether stitches or antibiotics are needed.');
      }
      if (/pastern|hoof|fetlock|knee|hock|leg|tendon/i.test(loc)) {
        addAilment('proud-flesh', 'Healing Tip', 'Lower-leg grazes heal best kept clean and protected so they don’t form proud flesh.');
      }
    }
    if (isHoofLeg) {
      addAilment('hoof-abscess', 'Very Common', 'Sudden foot soreness or heat in one hoof is very often a simple hoof abscess.');
      addAilment('thrush', 'Check the Frog', 'Dark, smelly crumbling frog tissue is classic thrush and responds well to clean dry care.');
      if (redFlags.hasRedFlag) {
        addAilment('laminitis', 'Rule Out First', 'Warm hooves with a strong pounding fetlock pulse need prompt vet care.');
      }
    }
  }

  if (!candidates.length) {
    addAilment('assessing-pain', 'Helpful Guide', 'Use normal resting vitals, appetite, and comfort moving to gauge whether it’s minor or needs a vet.');
  }

  // Proportionate, down-to-earth urgency — never tells an owner a wound is guaranteed safe without escalation rules
  let urgency = 'routine';
  let urgencyLabel = 'Home Care & Watch Closely';
  if (redFlags.isEmergency) {
    urgency = 'emergency';
    urgencyLabel = 'Contact Vet Promptly Today';
  } else if (redFlags.hasRedFlag) {
    urgency = 'vet-soon';
    urgencyLabel = 'Arrange Routine Vet Assessment (24–48h)';
  } else if (redFlags.watchNotes.length) {
    urgency = 'routine';
    urgencyLabel = 'Clean & Watch Closely (24–48h)';
  }

  const safeFirstAid = isEye
    ? [
        'Call your vet the same day for a quick green-dye scratch check (fluorescein stain).',
        'Pop a clean fly mask on or bring your horse into shade to stop them rubbing it.',
      ]
    : redFlags.isEmergency
    ? [
        'Keep your horse calm in a clean yard or stable and give your vet a ring with the summary below.',
        'If there is steady bleeding, press a clean pad or bandage gently over it while waiting.',
        'Avoid putting creams or powders into a deep wound before your vet sees it.',
      ]
    : redFlags.hasRedFlag
    ? [
        'Book a vet check within 24–48 hours and send them a clear photo next to a coin so they can gauge size and urgency.',
        isCut || isHoofLeg
          ? 'Gently rinse only the surrounding surface with cool clean water or plain saline—don’t dig inside or seal in infection with thick ointments.'
          : 'Avoid squeezing, poking, or putting harsh creams on the swelling until your vet has checked it.',
        'Keep your horse quiet in a clean area and check temperature (normal: 37.2–38.3°C) if they seem off.',
      ]
    : redFlags.isTendonZone && (isLump || isHoofLeg)
    ? [
        'Give them a couple of quiet days off work in a flat yard until you know if it’s just a minor knock or a strain.',
        'Cold-hosing the leg for 15 minutes twice a day helps bring down mild swelling and heat.',
        'If it stays warm, puffy, or tender after 24 hours—or they feel uneven—get your vet to scan it.',
      ]
    : isCut
    ? [
        'For a minor surface scrape, rinse gently with cool clean water or plain saline to wash out dirt.',
        'Pat dry with a clean cloth and apply a light barrier cream or fly repellent around (not deep inside) the edges.',
        'Snap a photo with a coin next to it so you can easily tell if it’s shrinking cleanly over the next couple of days.',
      ]
    : isSkin
    ? [
        'Keep the area clean, dry, and out of deep mud where possible; avoid picking hard dry scabs off raw skin.',
        'Soften stubborn scabs gently before washing and dry thoroughly with a clean towel afterwards.',
        'Keep grooming brushes and saddle pads separate if it could be fungal (like ringworm).',
      ]
    : [
        'Take a quick photo next to a coin or ruler so you have a baseline to compare in a week.',
        'Leave calm, non-painful bumps alone rather than squeezing or applying harsh creams.',
        'If your horse is bright, eating well, and moving comfortably, simply check it once a day for changes.',
      ];

  const avoidDoing = isEye
    ? [
        'Don’t put leftover human or steroid eye ointments into an unchecked horse eye.',
        'Keep soaps and chlorhexidine well away from the eye area.',
      ]
    : [
        'Skip hydrogen peroxide, rubbing alcohol, or strong undiluted iodine on fresh grazes—they sting and slow normal healing.',
        'Avoid tying off or putting harsh creams on unknown lumps until a vet confirms what they are.',
      ];

  const monitoringPlan = redFlags.isTendonZone
    ? [
        'Run your hand down both lower legs tomorrow morning to compare warmth and tightness side-by-side.',
        'Check they walk off comfortably in a straight line and easy turn.',
        'Call your vet if swelling spreads, feels hot, or your horse seems sore.',
      ]
    : [
        'Check once a day for spreading heat, puffiness, oozing, or tenderness.',
        'Watch that your horse stays bright, eats normally, and walks comfortably.',
        'If it hasn’t started settling in 2–3 days (or worsens at any point), send your vet the summary and photo.',
      ];

  const allNoticedSigns = [...quickCheckFlags, ...(intake.signs || [])];
  const briefParts = [
    `${horse.name} (${horse.breed || 'horse'}, ${horse.age || 'age n/a'}) — ${type} on ${loc}.`,
    allNoticedSigns.length ? `Noticed: ${allNoticedSigns.join(', ')}.` : 'All 4 quick safety checks normal; no urgent signs noted.',
    intake.description ? `Notes: ${cleanSentenceTail(intake.description)}.` : '',
    `Tetanus: ${clinical.tetanusDetail}.`,
  ].filter(Boolean);

  const headline = redFlags.isEmergency
    ? `Call Vet Today: ${type} (${loc})`
    : redFlags.hasRedFlag
    ? `Worth a Vet Check: ${type} (${loc})`
    : `Everyday Care & Watch Plan: ${type} (${loc})`;

  const extraWatch = redFlags.watchNotes.length ? ` ${redFlags.watchNotes.join(' ')}` : '';
  const visualFindings = hasPhoto
    ? `Your photo is saved locally on ${horse.name}’s timeline so you can track healing or share it with your vet.${extraWatch}`
    : `Practical checklist based on the location and signs you picked.${extraWatch}`;

  const base = {
    mode: 'offline-triage',
    headline,
    urgency,
    urgencyLabel,
    visualFindings,
    possibleConditions: candidates.slice(0, 3),
    safeFirstAid,
    avoidDoing,
    monitoringPlan,
    targetedBarnChecks: [],
    vetBrief: briefParts.join(' '),
    safetyOverrideReason: redFlags.isEmergency ? `Flagged because of: ${redFlags.reasons.join('; ')}.` : '',
  };

  return applyWoundSafetyFloor(base, intake, clinical, redFlags);
}

/**
 * CONVERSATIONAL ASK EQUICARE AI ASSISTANT
 * Grounded in the active horse's care/vitals records + top-scored ailments, feeds & supplements.
 * Resilient: if Gemini returns natural prose instead of JSON, renders it cleanly!
 */
export async function askEquiCareAssistant({ message, chatHistory = [], horseId, signal = null }) {
  const clinical = getClinicalContextForHorse(horseId);
  const horse = clinical.horse;
  const careRecords = getHorseCareRecords(horse.id).slice(0, 15);
  const activeSchedules = getAllActiveScheduledRecords(horse.id);
  const tokens = tokenizeQuery(message);

  const matchingAilments = EQUINE_AILMENTS.map((a) => ({ item: a, score: scoreAilment(a, tokens) }))
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.item);

  const matchingFeeds = FEED_TYPES.map((f) => ({ item: f, score: scoreFeed(f, tokens) }))
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item);

  const matchingSupps = SUPPLEMENTS_AND_NUTRIENTS.map((s) => ({ item: s, score: scoreSupplement(s, tokens) }))
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item);

  const recordsSummary = careRecords.length
    ? careRecords
        .map(
          (r) =>
            `- [${r.category}] ${r.title} (${r.date}${r.nextDueDate ? `, next due ${r.nextDueDate}` : ''})${r.provider ? ` by ${r.provider}` : ''}${r.notes ? `: ${r.notes}` : ''}`
        )
        .join('\n')
    : 'No care records logged yet.';

  const schedulesSummary = activeSchedules.length
    ? activeSchedules.map((s) => `- ${s.title}: last ${s.date}, next due ${s.nextDueDate || 'none'}`).join('\n')
    : 'No active due dates scheduled yet.';

  const recentTurns = chatHistory
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Owner' : 'EquiCare AI'}: ${m.text}`)
    .join('\n');

  const validIdsList = JSON.stringify(matchingAilments.map((a) => a.id));

  const prompt = `Answer the horse owner's question clearly, warmly, and in plain English using their horse's records and EquiCare's built-in guides.

ACTIVE HORSE PROFILE:
- Name: ${horse.name} | Breed: ${horse.breed || 'Unknown'} | Age: ${horse.age || 'Unknown'} | Sex: ${horse.sex || 'Unknown'} | Height: ${horse.height || 'Unknown'} | Color: ${horse.color || 'Unknown'}
- Vet: ${horse.vetName || 'Not set'} ${horse.vetPhone || ''} | Farrier: ${horse.farrierName || 'Not set'} ${horse.farrierPhone || ''}
- Notes: ${horse.notes || 'None'}
- Tetanus status: ${clinical.tetanusDetail}

UPCOMING / ACTIVE SCHEDULES:
${schedulesSummary}

RECENT CARE & VITALS LOG:
${recordsSummary}

${matchingAilments.length ? `RELEVANT BUILT-IN GUIDES:\n${matchingAilments.map((a) => `- ${a.name} (id: ${a.id}): ${a.summary} | Symptoms: ${a.symptoms.slice(0, 3).join('; ')} | First aid: ${a.firstAid.slice(0, 3).join(' ')}`).join('\n')}` : ''}

${matchingFeeds.length ? `RELEVANT FEED GUIDES:\n${matchingFeeds.map((f) => `- ${f.name}: ${f.howMuch} ${f.whenToFeed}`).join('\n')}` : ''}

${matchingSupps.length ? `RELEVANT VITAMINS & SUPPLEMENTS:\n${matchingSupps.map((s) => `- ${s.name}: ${s.summary} Watch out: ${s.watchOut}`).join('\n')}` : ''}

${recentTurns ? `RECENT CONVERSATION:\n${recentTurns}` : ''}

OWNER'S QUESTION:
"${message}"

Valid guide IDs to suggest if relevant: ${validIdsList}

Return JSON:
{
  "reply": "Clear, helpful plain-English answer (short paragraphs or - bullets). Flag urgent vet emergencies clearly.",
  "usedSources": ["Short source labels actually used, e.g., 'Willow Care Log', 'Laminitis Guide'"],
  "suggestedAilmentIds": ["optional up to 3 matching ids from the valid list above"]
}`;

  const resp = await callGeminiGenerate(
    {
      systemInstruction:
        'You are EquiCare AI, a warm, down-to-earth, practical equine care advisor helping everyday New Zealand horse owners in plain English. Give specific, tailored answers directly to the question asked—be calm and proportionate (reassure owners on minor everyday scratches or routine care while clearly flagging real emergencies like colic, laminitis, choke, eye injuries, or deep joint/tendon wounds). Never claim to replace a veterinarian.',
      parts: [{ text: prompt }],
    },
    60000,
    signal
  );

  // Resilient parsing: if Gemini returned valid prose instead of strict JSON, show it cleanly!
  try {
    const raw = parseJsonFromModelText(resp.text);
    const suggestedAilmentIds = asStringArray(raw.suggestedAilmentIds).filter((id) => VALID_AILMENT_IDS.has(id));
    return {
      mode: 'gemini',
      reply: String(raw.reply || resp.text),
      usedSources: asStringArray(raw.usedSources),
      suggestedAilmentIds: suggestedAilmentIds.slice(0, 3),
    };
  } catch {
    return {
      mode: 'gemini',
      reply: String(resp.text || '').replace(/^```[\s\S]*?\n|```$/g, '').trim(),
      usedSources: ['EquiCare Gemini AI'],
      suggestedAilmentIds: matchingAilments.slice(0, 2).map((a) => a.id),
    };
  }
}

/**
 * SMART BUILT-IN HORSE GUIDE Q&A (Scored, stopword-free, intent-aware — works offline!)
 */
export function searchEquiCareOffline({ message, horseId }) {
  const clinical = getClinicalContextForHorse(horseId);
  const horse = clinical.horse;
  const schedules = getAllActiveScheduledRecords(horse.id);
  const q = String(message || '').toLowerCase();
  const tokens = tokenizeQuery(message);

  const sections = [];
  const usedSources = [];
  const suggestedAilmentIds = [];

  const asksTreatment = /(how|treat|first aid|what should i do|what do i do|help|care for|manage|soak|poultice|clean|fix)/i.test(q);
  const asksSchedule =
    /\b(overdue|care schedule|care log|when\s+(?:are|is)\b.*\b(due|farrier|hoof|hooves|worm|teeth|dental|vaccin|tetanus)|due\s+(?:for|date|soon|next)|next\s+(?:farrier|hoof|hooves|trim|shoe|worm|drench|teeth|dental|float|vaccin|tetanus|vet)|last\s+(?:farrier|hoof|hooves|trim|shoe|worm|drench|teeth|dental|float|vaccin|tetanus|vet))\b/i.test(
      q
    );
  const asksVitals =
    !/mud\s*fever/i.test(q) &&
    /\b(vitals?|tpr|digital pulse|normal\s+(?:temp|temperature|heart|pulse|breathing|respiration)|check\s+(?:a\s+)?(?:pulse|temp|vitals?)|fever)\b/i.test(
      q
    );
  const asksDailyFeedAmount = /(how much.*(hay|feed|eat|water|salt)|daily.*(hay|feed|ration)|500\s*kg)/i.test(q);

  // 1. Horse's own care schedule intent
  if (asksSchedule) {
    const lines = schedules.map((s) => `- **${s.title}**: last done ${s.date}${s.nextDueDate ? ` (next due ${s.nextDueDate})` : ''}`);
    if (lines.length) {
      sections.push(`**${horse.name}’s Care Schedule:**\n${lines.join('\n')}`);
      usedSources.push(`${horse.name} Care Log`);
    } else {
      sections.push(`No care dates are logged for ${horse.name} yet—head to **Care Schedule** to record vaccines, teeth, worming, and hooves.`);
    }
  }

  // 2. Normal Vitals & Digital Pulse intent
  if (asksVitals) {
    sections.push(
      `**Normal Resting Horse Vitals:**\n- **Temperature:** 37.2–38.3°C (99.0–101.0°F) — over 38.5°C is a fever.\n- **Heart Rate (Pulse):** 28–44 bpm (feel under left jawbone or behind left elbow) — over 60 bpm at rest is urgent.\n- **Breathing:** 8–16 breaths/min.\n- **Digital Pulse:** Press two fingers gently against the back/sides of the fetlock or pastern; it should feel faint (a strong pounding pulse signals hoof inflammation like laminitis or an abscess).${
        clinical.vitalsRec ? `\n- **${horse.name}’s last logged vitals (${clinical.vitalsRec.date}):** ${clinical.vitalsRec.notes}` : ''
      }`
    );
    usedSources.push('Normal Horse Vitals');
  }

  // 3. General daily feeding amount intent
  if (asksDailyFeedAmount) {
    sections.push(
      `**Daily Feeding Basics (for a ~500 kg horse):**\n- **Forage (hay/pasture):** 1.5%–2.5% of body weight = **7.5–12.5 kg/day** (forage first, no gaps over 4 hours).\n- **Water:** **25–45 litres/day**, fresh and clean 24/7.\n- **Plain salt:** **20–30 g/day** (1–2 tablespoons) plus a plain salt block.\n- **Bucket meals:** Keep every meal under **1.5–2 kg dry weight** and open **Feed & Nutrition** for a tailored formula.`
    );
    usedSources.push('Feed & Nutrition Guide');
  }

  // 4. Unified relevance ranking across Ailments, Feeds, and Supplements
  const candidates = [
    ...EQUINE_AILMENTS.map((a) => ({ kind: 'ailment', item: a, score: scoreAilment(a, tokens) })),
    ...FEED_TYPES.map((f) => ({ kind: 'feed', item: f, score: scoreFeed(f, tokens) })),
    ...SUPPLEMENTS_AND_NUTRIENTS.map((s) => ({ kind: 'supp', item: s, score: scoreSupplement(s, tokens) })),
  ]
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score);

  const topScore = candidates[0]?.score || 0;
  const minScore = Math.max(4, Math.floor(topScore * 0.45));
  const bestMatches = candidates.filter((c) => c.score >= minScore).slice(0, 3);

  for (const hit of bestMatches) {
    if (hit.kind === 'ailment') {
      const a = hit.item;
      const parts = [`**${a.name}** (${a.severityLabel}): ${a.summary}`];
      if (asksTreatment && a.firstAid?.length) {
        parts.push(`*First aid / what to do:*\n${a.firstAid.slice(0, 3).map((s) => `- ${s}`).join('\n')}`);
      } else if (a.symptoms?.length) {
        parts.push(`*Key signs to look for:*\n${a.symptoms.slice(0, 3).map((s) => `- ${s}`).join('\n')}`);
      }
      if (a.severity === 'emergency' && a.redFlags?.length) {
        parts.push(`*Call the vet immediately if:* ${a.redFlags[0]}`);
      }
      sections.push(parts.join('\n'));
      usedSources.push(a.name);
      suggestedAilmentIds.push(a.id);
    } else if (hit.kind === 'feed') {
      const f = hit.item;
      sections.push(`**${f.name}:** ${f.howMuch} ${f.whenToFeed}\n*Watch out:* ${f.watchOut}`);
      usedSources.push('Feed & Nutrition Guide');
    } else if (hit.kind === 'supp') {
      const s = hit.item;
      sections.push(`**${s.name}:** ${s.summary}\n*Why it matters:* ${s.whatItDoes}\n*Watch out:* ${s.watchOut}`);
      usedSources.push('Vitamins & Supplements Guide');
    }
  }

  if (!sections.length) {
    sections.push(
      `I didn't find an exact topic in EquiCare’s built-in guides for "${message}".\n\nTry asking about a specific condition, symptom, or feed (like **colic**, **ryegrass staggers**, **mud fever**, **kissing spines**, **selenium**, **hoof poultice**, **tendon swelling**, or **when hooves are due**)—or connect a free Gemini API key in **Settings & Backup** to ask open-ended conversational questions.`
    );
  }

  return {
    mode: 'offline-search',
    reply: sections.join('\n\n'),
    usedSources: Array.from(new Set(usedSources)),
    suggestedAilmentIds,
  };
}
