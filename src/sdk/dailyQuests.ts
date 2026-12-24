const DAILY_KEY = 'pocketgames.shell.daily.v1';

export interface DailyQuest {
  id: string;
  slug: string;
  title: string;
  done: boolean;
}

export interface DailyState {
  date: string;
  streak: number;
  lastCompletedDate: string;
  quests: DailyQuest[];
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function defaultQuests(): DailyQuest[] {
  return [
    { id: 'q-ws', slug: 'water-sort', title: 'Play & advance in Water Sort', done: false },
    { id: 'q-cc', slug: 'critter-crush', title: 'Clear a Critter Crush level', done: false },
    { id: 'q-bb', slug: 'block-blast', title: 'Score 500+ in Block Blast', done: false },
    { id: 'q-any', slug: 'any', title: 'Try Fruit Merge, Tile Match, or Flow Connect', done: false },
  ];
}

export function getDailyState(): DailyState {
  const today = todayKey();
  try {
    const raw = window.localStorage.getItem(DAILY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyState>;
      if (parsed.date === today && Array.isArray(parsed.quests)) {
        return {
          date: today,
          streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
          lastCompletedDate: parsed.lastCompletedDate ?? '',
          quests: parsed.quests,
        };
      }
      // New day: preserve streak if yesterday was completed
      const prevStreak = typeof parsed.streak === 'number' ? parsed.streak : 0;
      const fresh: DailyState = {
        date: today,
        streak: prevStreak,
        lastCompletedDate: parsed.lastCompletedDate ?? '',
        quests: defaultQuests(),
      };
      saveDailyState(fresh);
      return fresh;
    }
  } catch {
    // ignore
  }
  const init: DailyState = {
    date: today,
    streak: 0,
    lastCompletedDate: '',
    quests: defaultQuests(),
  };
  saveDailyState(init);
  return init;
}

function saveDailyState(state: DailyState): void {
  try {
    window.localStorage.setItem(DAILY_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function recordDailyActivity(slug: string, score: number): void {
  const state = getDailyState();
  let changed = false;

  for (const q of state.quests) {
    if (q.done) continue;
    if (q.slug === 'water-sort' && slug === 'water-sort' && score >= 1) {
      q.done = true;
      changed = true;
    } else if (q.slug === 'critter-crush' && slug === 'critter-crush' && score >= 1) {
      q.done = true;
      changed = true;
    } else if (q.slug === 'block-blast' && slug === 'block-blast' && score >= 500) {
      q.done = true;
      changed = true;
    } else if (
      q.slug === 'any' &&
      (slug === 'fruit-merge' || slug === 'tile-match' || slug === 'flow-connect') &&
      score >= 1
    ) {
      q.done = true;
      changed = true;
    }
  }

  if (changed) {
    const anyDone = state.quests.some((q) => q.done);
    if (anyDone && state.lastCompletedDate !== state.date) {
      state.streak += 1;
      state.lastCompletedDate = state.date;
    }
    saveDailyState(state);
  }
}
