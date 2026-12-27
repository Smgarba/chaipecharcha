export function loadDraft(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(`chuskify_draft_${key}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed?.data ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveDraft(key, data) {
  try {
    window.localStorage.setItem(
      `chuskify_draft_${key}`,
      JSON.stringify({ data, savedAt: Date.now() })
    );
  } catch {
    // ignore quota / privacy mode
  }
}

export function clearDraft(key) {
  try {
    window.localStorage.removeItem(`chuskify_draft_${key}`);
  } catch {
    // ignore
  }
}
