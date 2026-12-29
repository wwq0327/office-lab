/** 纯函数：结果配文与双人对比载荷（无 DOM 依赖，便于校验脚本直接导入）。 */
import {
  ESCAPE_CAPTION_HASHTAGS,
  ESCAPE_SHARE_URL,
  type EndingId,
  type EscapeScore,
} from './friday-escape-core.ts';
import { getFridayDuo, type FridayDuoKind } from './friday-escape-duo.ts';

export interface EscapeDuoPayload {
  other: { id: EndingId; title: string };
  kind: FridayDuoKind;
  kindLabel: string;
  score: number;
  label: string;
  headline: string;
  comment: string;
  tip: string;
}

export interface EscapeExportPayload {
  score: EscapeScore;
  date: string;
  /** 带合法 ?from= 打开并完成逃生后才携带双人对比 */
  duo?: EscapeDuoPayload | null;
}

export function payloadFromEscapeScore(
  score: EscapeScore,
  date: string,
  fromEnding?: EndingId | null,
): EscapeExportPayload {
  if (!fromEnding) return { score, date };
  const duo = getFridayDuo(score.ending.id, fromEnding);
  if (!duo) return { score, date };
  return {
    score,
    date,
    duo: {
      other: { id: fromEnding, title: duo.otherTitle },
      kind: duo.kind,
      kindLabel: duo.kindLabel,
      score: duo.score,
      label: duo.label,
      headline: duo.headline,
      comment: duo.comment,
      tip: duo.tip,
    },
  };
}

export function buildEscapeCaption(payload: EscapeExportPayload): string {
  const { ending, clockOut, stealth, progress, serial, caught } = payload.score;
  const { duo } = payload;
  const lines = [
    `【周五 17:55 逃生${caught ? '失败战报' : '通行证'}】我的逃生称号是「${ending.title}」——${ending.report}`,
    `打卡时间：${clockOut} · 隐蔽值 ${stealth} / 推进度 ${progress} · NO. ${serial}`,
    `周五脱身绝技：${ending.skill}`,
    `今晚放飞建议：${ending.tonight}`,
  ];
  if (duo) {
    lines.push(
      `双人逃生对比：我和「${duo.other.title}」是「${duo.label}」· ${duo.kindLabel}，逃生同步率 ${duo.score}%——${duo.comment}`,
    );
  }
  lines.push(
    `工位研究所 · 第 14 号《周五 17:55 逃生模拟器》，来抢你的逃生通道 👉 ${ESCAPE_SHARE_URL}`,
    ESCAPE_CAPTION_HASHTAGS,
  );
  return lines.join('\n');
}
