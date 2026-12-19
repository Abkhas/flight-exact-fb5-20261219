// Three save slots. Browser storage is used when it works and a memory copy when it does not
// (private windows, or a page whose storage is off): the game never breaks on storage.
const KEY = 'squall-line.slots.v1';

function readStore() {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Storage is off: play on the memory copy.
  }
  return {};
}

export function createSaveSlots() {
  const slots = readStore();

  function persist() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(slots));
    } catch {
      // Memory only.
    }
  }

  return {
    list() {
      return [0, 1, 2].map((index) => slots[index] ?? null);
    },
    save(index, data) {
      slots[index] = { ...data, savedAt: Date.now() };
      persist();
    },
    load(index) {
      return slots[index] ?? null;
    },
    clear(index) {
      delete slots[index];
      persist();
    },
  };
}
