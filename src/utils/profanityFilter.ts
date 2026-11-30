export const FORUM_MESSAGE_MIN_LEN = 1;
export const FORUM_MESSAGE_MAX_LEN = 500;
export const FORUM_AUTHOR_MIN_LEN = 2;
export const FORUM_AUTHOR_MAX_LEN = 80;
export const FORUM_BAN_REASON_MAX_LEN = 200;

export interface ForumMessage {
  messageId: string;
  authorUid: string;
  authorName: string;
  isOwner: boolean;
  content: string;
  createdAtMs: number;
}

export interface ForumBanRecord {
  uid: string;
  userName: string;
  reason: string;
  bannedByUid: string;
  createdAtMs: number;
}

export interface ProfanityCheckResult {
  hasProfanity: boolean;
  matchedTerm: string | null;
  errorMessage: string | null;
}

// Accented Vietnamese swear words checked BEFORE stripping diacritics so safe words
// like "lớn" (size lớn), "cúc" (cổ không cúc), "đi", "đủ", "cũ" are never misflagged.
const ACCENTED_PROFANE_WORDS = new Set([
  'địt',
  'đụ',
  'đéo',
  'lồn',
  'cặc',
  'buồi',
  'đĩ',
  'đỉ',
  'cứt',
  'đm',
  'đmm',
  'đcm',
  'đcmm',
  'đkm',
  'đkmm',
  'cđm',
  'vcl',
  'vkl',
]);

// Unambiguous abbreviations, slang, obfuscations, and English profanity
const ABBR_AND_SLANG_TERMS = new Set([
  'cc',
  'cl',
  'clm',
  'clmm',
  'clgt',
  'cmm',
  'cmn',
  'cmnr',
  'ccmnr',
  'dm',
  'dmm',
  'dcm',
  'dcmm',
  'dkm',
  'dkmm',
  'vcl',
  'vkl',
  'vl',
  'vcc',
  'sml',
  'cdm',
  'ml',
  'loz',
  'l0n',
  'cac',
  'cak',
  'dit',
  'd1t',
  'deo',
  'buoi',
  'occho',
  'sucvat',
  'chode',
  'condi',
  'ditme',
  'duma',
  'dume',
  'fuck',
  'fck',
  'fuk',
  'shit',
  'bitch',
  'wtf',
  'stfu',
  'asshole',
]);

// Explicit multi-word profane phrases (checked on normalized unaccented space-joined text)
const PROFANE_PHRASES = [
  'oc cho',
  'suc vat',
  'cho de',
  'con di',
  'thang cho',
  'con cho',
  'me may',
  'con me may',
  'bo may',
  'thang ngu',
  'do ngu',
  'ngu vl',
  'ngu vcl',
  'vai lon',
  'vai lol',
  'vai cac',
  'cai lon',
  'cai cac',
  'dit me',
  'dit cu',
  'du ma',
  'du me',
  'deo me',
  'mat lon',
  'con lon',
];

function stripVietnameseAccents(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalizeLeetspeak(token: string): string {
  return token
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/!/g, 'i');
}

function collapseRepeatedChars(token: string): string {
  return token.replace(/([a-zđ])\1+/g, '$1');
}

function collapseDoubleTrailing(token: string): string {
  // Turns "clmmmm" -> "clmm", "dcmmm" -> "dcmm", "dmmm" -> "dmm"
  return token.replace(/([a-zđ])\1{2,}/g, '$1$1');
}

export function detectProfanity(rawText: string): ProfanityCheckResult {
  const lower = rawText.toLowerCase().trim();
  if (!lower) {
    return {hasProfanity: false, matchedTerm: null, errorMessage: null};
  }

  // 1. Tokenize accented text (preserving Vietnamese diacritics)
  const accentedTokens = lower
    .split(/\s+/)
    .map((t) => t.replace(/[.,\-_*~/+|!?"'()[\]{}:;<>]+/g, ''))
    .filter(Boolean);

  for (const tok of accentedTokens) {
    const collapsedAccented = collapseRepeatedChars(tok);
    if (ACCENTED_PROFANE_WORDS.has(tok) || ACCENTED_PROFANE_WORDS.has(collapsedAccented)) {
      return {
        hasProfanity: true,
        matchedTerm: tok,
        errorMessage:
          'Tin nhắn chứa từ ngữ thiếu lịch sự hoặc viết tắt thô tục. Vui lòng giữ văn minh khi trò chuyện.',
      };
    }
  }

  // 2. Check normalized unaccented tokens (handles c.c, d.c.m, c-l-m-m, clmmmm, l0n, etc.)
  const rawTokens = lower.split(/\s+/).filter(Boolean);
  const cleanedUnaccentedTokens: string[] = [];

  for (const rawTok of rawTokens) {
    // Keep track of whether raw token contains separator/leet obfuscation like l*n or l0n
    const hasObfuscation = /[*!@$01345]/.test(rawTok);
    const unaccented = stripVietnameseAccents(rawTok);
    const leetFixed = hasObfuscation ? normalizeLeetspeak(unaccented) : unaccented;
    const stripped = leetFixed.replace(/[^a-z0-9]/g, '');

    if (!stripped) continue;
    cleanedUnaccentedTokens.push(stripped);

    const doubleCollapsed = collapseDoubleTrailing(stripped);
    const singleCollapsed = collapseRepeatedChars(stripped);

    if (
      ABBR_AND_SLANG_TERMS.has(stripped) ||
      ABBR_AND_SLANG_TERMS.has(doubleCollapsed) ||
      ABBR_AND_SLANG_TERMS.has(singleCollapsed) ||
      (hasObfuscation && singleCollapsed === 'lon')
    ) {
      return {
        hasProfanity: true,
        matchedTerm: rawTok,
        errorMessage:
          'Tin nhắn chứa từ ngữ thiếu lịch sự hoặc viết tắt thô tục. Vui lòng giữ văn minh khi trò chuyện.',
      };
    }
  }

  // 3. Check space-separated single-letter evasion like "c c", "d c m", "c l m m"
  // while explicitly allowing clothing size sequences like "s m l" or "s m l xl"
  let i = 0;
  while (i < cleanedUnaccentedTokens.length) {
    if (cleanedUnaccentedTokens[i].length === 1) {
      let j = i;
      while (j < cleanedUnaccentedTokens.length && cleanedUnaccentedTokens[j].length === 1) {
        j += 1;
      }
      if (j - i >= 2) {
        const joined = cleanedUnaccentedTokens.slice(i, j).join('');
        const isClothingSizeList = joined === 'sml' || joined === 'sm';
        if (
          !isClothingSizeList &&
          (ABBR_AND_SLANG_TERMS.has(joined) ||
            ABBR_AND_SLANG_TERMS.has(collapseDoubleTrailing(joined)) ||
            ABBR_AND_SLANG_TERMS.has(collapseRepeatedChars(joined)))
        ) {
          return {
            hasProfanity: true,
            matchedTerm: joined,
            errorMessage:
              'Tin nhắn chứa từ ngữ viết tắt thô tục (kể cả tách chữ). Vui lòng chỉnh sửa trước khi gửi.',
          };
        }
      }
      i = j;
    } else {
      i += 1;
    }
  }

  // 4. Check explicit multi-word phrases
  const joinedNormalized = ` ${cleanedUnaccentedTokens.join(' ')} `;
  for (const phrase of PROFANE_PHRASES) {
    if (joinedNormalized.includes(` ${phrase} `)) {
      return {
        hasProfanity: true,
        matchedTerm: phrase,
        errorMessage:
          'Tin nhắn chứa cụm từ thiếu lịch sự. Vui lòng sử dụng ngôn từ phù hợp trong diễn đàn.',
      };
    }
  }

  return {
    hasProfanity: false,
    matchedTerm: null,
    errorMessage: null,
  };
}

export function sanitizeForumAuthorName(rawName: string, fallbackName = 'Thành viên'): string {
  const cleaned = rawName.trim() || fallbackName.trim() || 'Thành viên';
  const padded = cleaned.length < FORUM_AUTHOR_MIN_LEN ? `${cleaned} KH` : cleaned;
  return padded.slice(0, FORUM_AUTHOR_MAX_LEN);
}

export function sanitizeForumMessageContent(rawContent: string): string {
  return rawContent.trim().slice(0, FORUM_MESSAGE_MAX_LEN);
}

export function validateForumMessageInput(rawContent: string): string | null {
  const trimmed = rawContent.trim();
  if (trimmed.length < FORUM_MESSAGE_MIN_LEN) {
    return 'Vui lòng nhập nội dung tin nhắn.';
  }
  if (trimmed.length > FORUM_MESSAGE_MAX_LEN) {
    return `Tin nhắn tối đa ${FORUM_MESSAGE_MAX_LEN} ký tự.`;
  }
  const profanity = detectProfanity(trimmed);
  if (profanity.hasProfanity) {
    return profanity.errorMessage;
  }
  return null;
}

export function formatForumTime(ms: number): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}
