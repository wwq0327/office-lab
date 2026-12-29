/**
 * 《周五 17:55 逃生模拟器》· 周五下午限定彩蛋。
 * 仅基于客户端本地时间（new Date()）：周五 14:00–19:00 展示「周五限定 · 真实逃生演习进行中」，
 * 17:00–18:30 为冲刺时段并给出动态倒计时；非周五时段只在副信息位留一行极轻的「距下个周五」提示。
 * 支持 ?friday=1 预览彩蛋（模拟周五 17:57 起倒数至 18:00），?friday=0 可强制关闭便于测试。
 */

export type FridayEasterMode = 'auto' | 'on' | 'off';
export type FridayEasterPhase = 'before' | 'sprint' | 'lastcall' | 'closing' | 'after' | 'off';

export const FRIDAY_EASTER_BADGE = '周五限定 · 真实逃生演习进行中';
export const FRIDAY_EASTER_START_SEC = 14 * 3600;
export const FRIDAY_EASTER_END_SEC = 19 * 3600;
export const FRIDAY_SPRINT_SEC = 17 * 3600;
export const FRIDAY_TARGET_SEC = 17 * 3600 + 55 * 60;
export const FRIDAY_CLOCK_OFF_SEC = 18 * 3600;
export const FRIDAY_WRAP_SEC = 18 * 3600 + 30 * 60;
export const FRIDAY_PREVIEW_SEC = 17 * 3600 + 57 * 60;

export interface FridayEasterState {
  active: boolean;
  preview: boolean;
  phase: FridayEasterPhase;
  badge: string;
  mood: string;
  countdownLabel: string;
  countdownText: string;
  clockText: string;
  lightNote: string;
}

export interface FridayEasterOptions {
  mode?: FridayEasterMode;
  /** 仅用于 ?friday=1 预览：从 17:57 起随真实时间流逝递减 */
  previewElapsedMs?: number;
}

export function parseFridayEasterMode(raw: string | null | undefined): FridayEasterMode {
  if (!raw) return 'auto';
  const value = raw.trim().toLowerCase();
  if (value === '1' || value === 'true' || value === 'on' || value === 'yes') return 'on';
  if (value === '0' || value === 'false' || value === 'off' || value === 'no') return 'off';
  return 'auto';
}

export function secondsOfDay(date: Date): number {
  return date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
}

export function formatFridayCountdown(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${String(h).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`;
}

function formatClockText(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600) % 24;
  const m = Math.floor((sec % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function nextFridayDayDiff(now: Date): number {
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 17, 55, 0, 0);
  const day = now.getDay();
  let add = (5 - day + 7) % 7;
  if (add === 0 && now.getTime() >= target.getTime()) add = 7;
  target.setDate(target.getDate() + add);
  const startToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const startTarget = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((startTarget - startToday) / 86400000);
}

function lightNoteFor(now: Date): string {
  if (now.getDay() === 5) {
    const sec = secondsOfDay(now);
    if (sec < FRIDAY_EASTER_START_SEC) return '周五限定演习 14:00 开始 · 今天 17:55 准点逃生';
    if (sec >= FRIDAY_EASTER_END_SEC) return '本周演习已结束 · 距下个周五 17:55 还有 7 天';
  }
  return `距下个周五 17:55 还有 ${Math.max(1, nextFridayDayDiff(now))} 天`;
}

interface PhaseCopy {
  phase: Exclude<FridayEasterPhase, 'off'>;
  mood: string;
  countdownLabel: string;
  targetSec: number;
}

function phaseCopyFor(sec: number): PhaseCopy {
  if (sec < FRIDAY_SPRINT_SEC) {
    return {
      phase: 'before',
      mood: '14:00 已过，心已经飘到周五晚上了；先把硬活塞进 17:55 前。',
      countdownLabel: '距 17:55 下班冲刺',
      targetSec: FRIDAY_TARGET_SEC,
    };
  }
  if (sec < FRIDAY_TARGET_SEC) {
    return {
      phase: 'sprint',
      mood: '17 点冲刺时段：能今天收尾的绝不拖到周一，能准点走的绝不加班。',
      countdownLabel: '距 17:55 下班冲刺',
      targetSec: FRIDAY_TARGET_SEC,
    };
  }
  if (sec < FRIDAY_CLOCK_OFF_SEC) {
    return {
      phase: 'lastcall',
      mood: '17:55 已到，包拉链拉好、工牌握紧，接下来每一步都别回头。',
      countdownLabel: '距 18:00 关机',
      targetSec: FRIDAY_CLOCK_OFF_SEC,
    };
  }
  if (sec < FRIDAY_WRAP_SEC) {
    return {
      phase: 'closing',
      mood: '18:00 已过，电梯口全是同路人；先走的已经在吹晚风了。',
      countdownLabel: '距 18:30 收尾',
      targetSec: FRIDAY_WRAP_SEC,
    };
  }
  return {
    phase: 'after',
    mood: '演习收尾，还没走的别接新消息——今晚的饭不等人。',
    countdownLabel: '距演习收尾',
    targetSec: FRIDAY_EASTER_END_SEC,
  };
}

function activeState(sec: number, preview: boolean): FridayEasterState {
  const copy = phaseCopyFor(sec);
  return {
    active: true,
    preview,
    phase: copy.phase,
    badge: FRIDAY_EASTER_BADGE,
    mood: copy.mood,
    countdownLabel: copy.countdownLabel,
    countdownText: formatFridayCountdown(copy.targetSec - sec),
    clockText: formatClockText(sec),
    lightNote: '',
  };
}

/** 根据本地时间 / URL 模式解析周五彩蛋状态；纯函数，便于校验脚本断言 */
export function getFridayEasterState(
  now: Date,
  options: FridayEasterOptions = {},
): FridayEasterState {
  const mode = options.mode ?? 'auto';
  if (mode === 'off') {
    return {
      active: false,
      preview: false,
      phase: 'off',
      badge: FRIDAY_EASTER_BADGE,
      mood: '',
      countdownLabel: '',
      countdownText: '',
      clockText: formatClockText(secondsOfDay(now)),
      lightNote: `距下个周五 17:55 还有 ${Math.max(1, nextFridayDayDiff(now))} 天`,
    };
  }
  if (mode === 'on') {
    const elapsedSec = Math.max(0, Math.floor((options.previewElapsedMs ?? 0) / 1000));
    const sec = Math.min(FRIDAY_EASTER_END_SEC - 1, FRIDAY_PREVIEW_SEC + elapsedSec);
    return activeState(sec, true);
  }
  const sec = secondsOfDay(now);
  if (now.getDay() === 5 && sec >= FRIDAY_EASTER_START_SEC && sec < FRIDAY_EASTER_END_SEC) {
    return activeState(sec, false);
  }
  return {
    active: false,
    preview: false,
    phase: 'off',
    badge: FRIDAY_EASTER_BADGE,
    mood: '',
    countdownLabel: '',
    countdownText: '',
    clockText: formatClockText(sec),
    lightNote: lightNoteFor(now),
  };
}
