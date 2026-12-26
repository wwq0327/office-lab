/**
 * 6 种职场野生动物的原创矢量插画（纯路径数据，零依赖）
 * 同一份路径既生成 DOM 内联 SVG，也供 Canvas 导出绘制，保证同构。
 */
import type { AnimalId } from './office-animal-core';

type Token = string;

interface ArtShape {
  d: string;
  fill?: Token | 'none';
  stroke?: Token;
  sw?: number;
  dash?: string;
  opacity?: number;
}

const BASE: Record<string, string> = {
  ink: '#2B2118',
  paper: '#FBF6EC',
  white: '#FFFDF8',
  amber: '#D97706',
  amberDeep: '#B45309',
  shadow: '#E6D5B4',
  olive: '#71804A',
  oliveDark: '#4E5A33',
  ear: '#D9A184',
};

const ANIMAL_COLORS: Record<AnimalId, Record<string, string>> = {
  capybara: { coat: '#B87B45', coatDark: '#8E5A2E', belly: '#E2B981' },
  meerkat: { coat: '#DDA96D', coatDark: '#A9743C', belly: '#F3D9B2' },
  owl: { coat: '#A57445', coatDark: '#744C29', belly: '#EDD3A9' },
  collie: { coat: '#2E2823', coatDark: '#1C1815', belly: '#FFF9EE' },
  sloth: { coat: '#AF9A82', coatDark: '#7E6C58', belly: '#E9DCC9' },
  raccoon: { coat: '#968D84', coatDark: '#4A433D', belly: '#F1E7D9' },
};

const circle = (cx: number, cy: number, r: number): string =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const ellipse = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;

/** 平涂 + 墨线，勾出自然博物馆图版的标本感 */
function inkShape(
  d: string,
  fill: Token | 'none',
  stroke: Token = 'ink',
  sw = 4.5,
  extra: Partial<ArtShape> = {},
): ArtShape {
  return { d, fill, stroke, sw, ...extra };
}

const ART: Record<AnimalId, ArtShape[]> = {
  /* ---------- 1. 工位水豚：顶柚子、泡温水、闭眼稳坐 ---------- */
  capybara: [
    { d: ellipse(110, 191, 76, 9), fill: 'shadow', opacity: 0.85 },
    inkShape(
      'M48 168 C42 128 58 98 108 96 C158 94 178 124 172 168 C170 182 154 188 110 188 C66 188 50 182 48 168 Z',
      'coat',
      'ink',
      4.5,
    ),
    { d: 'M72 178 C66 154 78 134 110 132 C142 134 154 154 148 178 C140 184 80 184 72 178 Z', fill: 'belly', opacity: 0.85 },
    inkShape(
      'M54 172 C46 182 58 190 78 190 L100 190 C106 184 102 174 94 170 Z',
      'coatDark',
      'ink',
      4,
    ),
    inkShape(
      'M126 170 C118 174 114 184 120 190 L142 190 C162 190 174 182 166 172 Z',
      'coatDark',
      'ink',
      4,
    ),
    inkShape('M84 58 C74 46 80 34 92 38 C100 40 102 50 98 60 Z', 'coatDark', 'ink', 4),
    inkShape('M136 58 C146 46 140 34 128 38 C120 40 118 50 122 60 Z', 'coatDark', 'ink', 4),
    inkShape(
      'M78 94 C72 66 88 48 110 48 C132 48 148 66 142 94 C138 114 128 122 110 122 C92 122 82 114 78 94 Z',
      'coat',
      'ink',
      4.5,
    ),
    inkShape(
      'M92 98 C92 86 128 86 128 98 C128 112 120 120 110 120 C100 120 92 112 92 98 Z',
      'belly',
      'ink',
      3.5,
    ),
    { d: 'M87 78 Q92 72 97 78', fill: 'none', stroke: 'ink', sw: 4 },
    { d: 'M123 78 Q128 72 133 78', fill: 'none', stroke: 'ink', sw: 4 },
    { d: ellipse(103, 98, 2.8, 1.9), fill: 'ink' },
    { d: ellipse(117, 98, 2.8, 1.9), fill: 'ink' },
    { d: 'M110 101 L110 107', fill: 'none', stroke: 'ink', sw: 3 },
    { d: 'M110 107 Q104 113 98 109', fill: 'none', stroke: 'ink', sw: 3 },
    { d: 'M110 107 Q116 113 122 109', fill: 'none', stroke: 'ink', sw: 3 },
    inkShape(circle(110, 36, 16), 'amber', 'ink', 4),
    { d: 'M100 33 Q102 27 108 25', fill: 'none', stroke: 'white', sw: 2.5, opacity: 0.75 },
    inkShape('M110 22 Q122 10 136 16 Q130 28 114 28 Z', 'olive', 'ink', 3.5),
    { d: 'M110 21 L108 14', fill: 'none', stroke: 'ink', sw: 3.5 },
    inkShape('M172 188 Q184 168 200 174 Q192 190 172 188 Z', 'olive', 'ink', 3.5),
    inkShape('M34 188 Q30 174 20 170 Q18 182 34 188 Z', 'olive', 'ink', 3.5),
  ],

  /* ---------- 2. 警觉狐獴：直立放哨、竖耳扫视 ---------- */
  meerkat: [
    { d: ellipse(110, 196, 64, 8), fill: 'shadow', opacity: 0.85 },
    inkShape(
      'M138 172 C160 178 178 172 188 160 C194 152 186 146 178 152 C170 160 156 164 140 158 Z',
      'coatDark',
      'ink',
      4,
    ),
    inkShape(
      'M76 174 C68 140 72 108 88 88 C96 78 124 78 132 88 C148 108 152 140 144 174 C132 182 88 182 76 174 Z',
      'coat',
      'ink',
      4.5,
    ),
    { d: 'M92 172 C86 142 90 116 102 102 C108 96 116 96 120 102 C132 116 134 142 128 172 C118 176 102 176 92 172 Z', fill: 'belly', opacity: 0.95 },
    inkShape(
      'M78 174 C74 184 82 190 96 190 L104 190 C108 184 104 176 98 172 Z',
      'coatDark',
      'ink',
      4,
    ),
    inkShape(
      'M122 172 C116 176 112 184 116 190 L124 190 C138 190 146 184 142 174 Z',
      'coatDark',
      'ink',
      4,
    ),
    inkShape(
      'M78 118 C68 130 68 148 78 158 C84 162 90 158 88 150 C84 140 88 128 94 122 Z',
      'coatDark',
      'ink',
      4,
    ),
    inkShape(
      'M142 118 C152 130 152 148 142 158 C136 162 130 158 132 150 C136 140 132 128 126 122 Z',
      'coatDark',
      'ink',
      4,
    ),
    inkShape(circle(84, 50, 9), 'coatDark', 'ink', 4),
    inkShape(circle(136, 50, 9), 'coatDark', 'ink', 4),
    inkShape(
      'M80 78 C72 56 86 36 110 36 C134 36 148 56 140 78 C134 94 124 100 110 100 C96 100 86 94 80 78 Z',
      'coat',
      'ink',
      4.5,
    ),
    { d: 'M86 62 C94 56 106 60 106 72 C106 82 94 86 86 78 C82 72 82 66 86 62 Z', fill: 'coatDark' },
    { d: 'M134 62 C126 56 114 60 114 72 C114 82 126 86 134 78 C138 72 138 66 134 62 Z', fill: 'coatDark' },
    { d: circle(96, 71, 4.6), fill: 'white', stroke: 'ink', sw: 2 },
    { d: circle(124, 71, 4.6), fill: 'white', stroke: 'ink', sw: 2 },
    { d: circle(96.8, 71.5, 2.1), fill: 'ink' },
    { d: circle(123.2, 71.5, 2.1), fill: 'ink' },
    { d: circle(97.6, 70.2, 0.9), fill: 'white' },
    { d: circle(124, 70.2, 0.9), fill: 'white' },
    inkShape(
      'M98 84 C102 78 118 78 122 84 C124 92 118 98 110 99 C102 98 96 92 98 84 Z',
      'belly',
      'ink',
      3,
    ),
    { d: 'M105 85 Q110 82 115 85 Q115 90 110 91 Q105 90 105 85 Z', fill: 'ink' },
    { d: 'M110 91 L110 94', fill: 'none', stroke: 'ink', sw: 2.5 },
    { d: 'M110 94 Q105 98 101 95', fill: 'none', stroke: 'ink', sw: 2.5 },
    { d: 'M110 94 Q115 98 119 95', fill: 'none', stroke: 'ink', sw: 2.5 },
    { d: 'M58 36 L46 28', fill: 'none', stroke: 'amber', sw: 4 },
    { d: 'M162 36 L174 28', fill: 'none', stroke: 'amber', sw: 4 },
    { d: 'M110 24 L110 12', fill: 'none', stroke: 'amber', sw: 4 },
    inkShape('M32 188 Q26 172 16 168 Q16 180 32 188 Z', 'olive', 'ink', 3.5),
    inkShape('M190 188 Q196 174 206 170 Q206 182 190 188 Z', 'olive', 'ink', 3.5),
  ],

  /* ---------- 3. 深夜猫头鹰：大眼、耳羽、栖枝配月牙 ---------- */
  owl: [
    { d: circle(176, 42, 22), fill: 'amber' },
    { d: circle(187, 33, 17), fill: 'paper' },
    { d: 'M18 182 Q110 166 202 178', fill: 'none', stroke: 'ink', sw: 8 },
    { d: 'M166 174 Q182 154 198 150', fill: 'none', stroke: 'ink', sw: 5 },
    inkShape('M190 152 Q198 138 210 140 Q210 152 196 156 Z', 'olive', 'ink', 3),
    inkShape('M24 180 Q14 166 20 152 Q32 160 32 178 Z', 'olive', 'ink', 3),
    inkShape('M70 70 L52 32 Q72 34 90 52 Z', 'coatDark', 'ink', 4.5),
    inkShape('M150 70 L168 32 Q148 34 130 52 Z', 'coatDark', 'ink', 4.5),
    inkShape(
      'M110 52 C152 52 176 96 172 138 C170 170 146 184 110 184 C74 184 50 170 48 138 C44 96 68 52 110 52 Z',
      'coat',
      'ink',
      4.5,
    ),
    inkShape(
      'M54 124 C48 146 58 168 82 178 C76 156 74 138 78 118 C68 114 58 116 54 124 Z',
      'coatDark',
      'ink',
      4,
    ),
    inkShape(
      'M166 124 C172 146 162 168 138 178 C144 156 146 138 142 118 C152 114 162 116 166 124 Z',
      'coatDark',
      'ink',
      4,
    ),
    inkShape(
      'M110 76 C144 76 162 100 158 124 C154 148 134 162 110 162 C86 162 66 148 62 124 C58 100 76 76 110 76 Z',
      'belly',
      'ink',
      3.5,
    ),
    { d: circle(85, 114, 21), fill: 'white', stroke: 'ink', sw: 4 },
    { d: circle(135, 114, 21), fill: 'white', stroke: 'ink', sw: 4 },
    { d: circle(85, 114, 12.5), fill: 'amber', stroke: 'ink', sw: 3 },
    { d: circle(135, 114, 12.5), fill: 'amber', stroke: 'ink', sw: 3 },
    { d: circle(85, 114, 6.5), fill: 'ink' },
    { d: circle(135, 114, 6.5), fill: 'ink' },
    { d: circle(80, 108, 3.6), fill: 'white' },
    { d: circle(130, 108, 3.6), fill: 'white' },
    { d: 'M62 98 Q78 85 98 96', fill: 'none', stroke: 'ink', sw: 4 },
    { d: 'M158 98 Q142 85 122 96', fill: 'none', stroke: 'ink', sw: 4 },
    inkShape('M110 118 L120 134 Q110 146 100 134 Z', 'amberDeep', 'ink', 4),
    { d: 'M94 154 Q99 160 104 154', fill: 'none', stroke: 'coatDark', sw: 3 },
    { d: 'M116 154 Q121 160 126 154', fill: 'none', stroke: 'coatDark', sw: 3 },
    { d: 'M105 166 Q110 172 115 166', fill: 'none', stroke: 'coatDark', sw: 3 },
    { d: 'M88 186 Q86 194 78 194', fill: 'none', stroke: 'ink', sw: 3.5 },
    { d: 'M96 186 Q96 195 90 196', fill: 'none', stroke: 'ink', sw: 3.5 },
    { d: 'M132 186 Q134 194 142 194', fill: 'none', stroke: 'ink', sw: 3.5 },
    { d: 'M124 186 Q124 195 130 196', fill: 'none', stroke: 'ink', sw: 3.5 },
  ],

  /* ---------- 4. 卷王边牧：立耳、白通鼻、琥珀小领巾 ---------- */
  collie: [
    { d: ellipse(110, 198, 70, 8), fill: 'shadow', opacity: 0.85 },
    { d: 'M40 198 C44 162 70 144 110 144 C150 144 176 162 180 198 Z', fill: 'coat', stroke: 'ink', sw: 4.5 },
    { d: 'M84 198 C84 176 94 162 110 158 C126 162 136 176 136 198 Z', fill: 'belly' },
    inkShape('M68 76 L52 24 Q68 18 88 44 Z', 'coat', 'ink', 4.5),
    { d: 'M68 66 L60 38 Q70 36 80 48 Z', fill: 'ear' },
    inkShape('M152 76 L168 24 Q152 18 132 44 Z', 'coat', 'ink', 4.5),
    { d: 'M152 66 L160 38 Q150 36 140 48 Z', fill: 'ear' },
    inkShape(
      'M66 102 C60 68 80 46 110 46 C140 46 160 68 154 102 C150 132 132 148 110 148 C88 148 70 132 66 102 Z',
      'coat',
      'ink',
      4.5,
    ),
    { d: 'M108 48 C100 58 96 72 98 88 C100 100 106 108 110 114 C114 108 120 100 122 88 C124 72 120 58 112 48 Z', fill: 'belly' },
    { d: 'M84 112 C84 98 136 98 136 112 C136 130 124 142 110 142 C96 142 84 130 84 112 Z', fill: 'belly' },
    { d: ellipse(90, 82, 5, 2.6), fill: 'amber' },
    { d: ellipse(130, 82, 5, 2.6), fill: 'amber' },
    { d: circle(90, 94, 5), fill: 'white', stroke: 'ink', sw: 2.5 },
    { d: circle(130, 94, 5), fill: 'white', stroke: 'ink', sw: 2.5 },
    { d: circle(91, 94.5, 2.6), fill: 'ink' },
    { d: circle(131, 94.5, 2.6), fill: 'ink' },
    { d: circle(89.8, 93.2, 1), fill: 'white' },
    { d: circle(129.8, 93.2, 1), fill: 'white' },
    { d: 'M101 112 Q110 107 119 112 Q119 121 110 123 Q101 121 101 112 Z', fill: 'ink' },
    { d: ellipse(107, 113, 2.4, 1.2), fill: 'white', opacity: 0.45 },
    { d: 'M110 123 L110 128', fill: 'none', stroke: 'ink', sw: 3 },
    { d: 'M110 128 Q103 135 96 131', fill: 'none', stroke: 'ink', sw: 3 },
    { d: 'M110 128 Q117 135 124 131', fill: 'none', stroke: 'ink', sw: 3 },
    { d: 'M104 132 Q110 142 116 132 Z', fill: 'ear' },
    inkShape('M68 148 Q110 164 152 148 L136 184 L110 168 L84 184 Z', 'amber', 'ink', 4),
    { d: 'M90 160 Q110 170 130 160', fill: 'none', stroke: 'amberDeep', sw: 3 },
    { d: circle(97, 161, 2.6), fill: 'belly', opacity: 0.9 },
    { d: circle(123, 161, 2.6), fill: 'belly', opacity: 0.9 },
    { d: circle(110, 174, 2.6), fill: 'belly', opacity: 0.9 },
    { d: 'M182 60 L182 78', fill: 'none', stroke: 'amber', sw: 4 },
    { d: 'M173 69 L191 69', fill: 'none', stroke: 'amber', sw: 4 },
    { d: circle(42, 58, 4.5), fill: 'amber' },
  ],

  /* ---------- 5. 慢充树懒：倒挂枝头、眯眼慢充、飘着小 zzz ---------- */
  sloth: [
    inkShape(
      'M78 84 C66 62 58 44 68 36 C78 28 90 36 90 48 C90 58 94 68 100 78 Z',
      'coat',
      'ink',
      4,
    ),
    inkShape(
      'M142 84 C154 62 162 44 152 36 C142 28 130 36 130 48 C130 58 126 68 120 78 Z',
      'coat',
      'ink',
      4,
    ),
    { d: 'M14 44 Q110 28 206 42', fill: 'none', stroke: 'ink', sw: 8 },
    { d: 'M170 36 Q182 20 196 16', fill: 'none', stroke: 'ink', sw: 4 },
    inkShape('M190 40 Q200 26 212 30 Q210 44 194 44 Z', 'olive', 'ink', 3),
    inkShape('M22 44 Q10 32 8 20 Q22 22 28 40 Z', 'olive', 'ink', 3),
    { d: 'M62 32 Q54 36 58 44', fill: 'none', stroke: 'coatDark', sw: 3.5 },
    { d: 'M70 30 Q64 36 66 44', fill: 'none', stroke: 'coatDark', sw: 3.5 },
    { d: 'M158 32 Q166 36 162 44', fill: 'none', stroke: 'coatDark', sw: 3.5 },
    { d: 'M150 30 Q156 36 154 44', fill: 'none', stroke: 'coatDark', sw: 3.5 },
    inkShape(
      'M76 72 C60 100 62 134 84 152 C100 164 120 164 136 152 C158 134 160 100 144 72 C132 60 88 60 76 72 Z',
      'coat',
      'ink',
      4.5,
    ),
    { d: 'M92 96 C86 116 90 134 110 144 C130 134 134 116 128 96 C120 88 100 88 92 96 Z', fill: 'belly', opacity: 0.95 },
    inkShape(
      'M82 152 C78 174 90 194 110 194 C130 194 142 174 138 152 C130 142 90 142 82 152 Z',
      'coat',
      'ink',
      4.5,
    ),
    { d: 'M86 162 C94 156 104 160 106 170 C104 178 94 180 88 174 C84 170 84 166 86 162 Z', fill: 'coatDark' },
    { d: 'M134 162 C126 156 116 160 114 170 C116 178 126 180 132 174 C136 170 136 166 134 162 Z', fill: 'coatDark' },
    { d: 'M90 168 Q95 173 100 168', fill: 'none', stroke: 'paper', sw: 3 },
    { d: 'M120 168 Q125 173 130 168', fill: 'none', stroke: 'paper', sw: 3 },
    inkShape(
      'M98 174 C102 168 118 168 122 174 C124 182 118 188 110 189 C102 188 96 182 98 174 Z',
      'belly',
      'ink',
      3,
    ),
    { d: 'M105 176 Q110 173 115 176 Q115 181 110 182 Q105 181 105 176 Z', fill: 'ink' },
    { d: 'M110 182 L110 185', fill: 'none', stroke: 'ink', sw: 2.5 },
    { d: 'M110 185 Q105 189 101 186', fill: 'none', stroke: 'ink', sw: 2.5 },
    { d: 'M110 185 Q115 189 119 186', fill: 'none', stroke: 'ink', sw: 2.5 },
    { d: 'M162 116 L174 116 L162 130 L174 130', fill: 'none', stroke: 'amber', sw: 4 },
    { d: 'M178 90 L192 90 L178 106 L192 106', fill: 'none', stroke: 'amber', sw: 4.5 },
  ],

  /* ---------- 6. 摸鱼小浣熊：眼罩、条纹尾巴、端面碗拿筷子 ---------- */
  raccoon: [
    { d: ellipse(110, 198, 80, 9), fill: 'shadow', opacity: 0.85 },
    inkShape(
      'M146 170 C172 184 204 170 206 140 C208 118 186 108 172 120 C162 128 166 142 178 142 C186 142 190 150 186 158 C178 170 158 164 144 156 Z',
      'coat',
      'ink',
      4.5,
    ),
    { d: 'M170 122 C180 114 194 114 200 122 C194 126 178 128 170 122 Z', fill: 'coatDark' },
    { d: 'M170 140 C180 134 194 134 202 142 C198 148 182 150 170 140 Z', fill: 'coatDark' },
    { d: 'M164 158 C174 152 186 154 194 160 C186 168 174 168 164 158 Z', fill: 'coatDark' },
    inkShape(
      'M50 190 C48 146 66 120 110 120 C154 120 172 146 170 190 Z',
      'coat',
      'ink',
      4.5,
    ),
    { d: 'M86 190 C82 164 90 144 110 140 C130 144 138 164 134 190 Z', fill: 'belly', opacity: 0.95 },
    inkShape('M68 58 C56 34 66 22 78 24 C90 26 94 40 92 50 Z', 'coatDark', 'ink', 4),
    { d: 'M72 50 C66 36 72 30 80 32 C86 34 88 42 86 48 Z', fill: 'belly' },
    inkShape('M152 58 C164 34 154 22 142 24 C130 26 126 40 128 50 Z', 'coatDark', 'ink', 4),
    { d: 'M148 50 C154 36 148 30 140 32 C134 34 132 42 134 48 Z', fill: 'belly' },
    inkShape(
      'M62 96 C58 60 82 38 110 38 C138 38 162 60 158 96 C154 126 136 140 110 140 C84 140 66 126 62 96 Z',
      'coat',
      'ink',
      4.5,
    ),
    inkShape(
      'M68 92 C72 74 94 72 110 86 C126 72 148 74 152 92 C154 108 134 116 118 108 C114 106 112 102 110 98 C108 102 106 106 102 108 C86 116 66 108 68 92 Z',
      'coatDark',
      'ink',
      3,
    ),
    { d: circle(88, 92, 9.5), fill: 'white', stroke: 'ink', sw: 2.8 },
    { d: circle(132, 92, 9.5), fill: 'white', stroke: 'ink', sw: 2.8 },
    { d: circle(90, 92, 4.6), fill: 'ink' },
    { d: circle(134, 92, 4.6), fill: 'ink' },
    { d: circle(88.4, 90.2, 1.8), fill: 'white' },
    { d: circle(132.4, 90.2, 1.8), fill: 'white' },
    inkShape(
      'M90 112 C94 102 126 102 130 112 C132 126 122 134 110 134 C98 134 88 126 90 112 Z',
      'belly',
      'ink',
      3,
    ),
    { d: 'M101 111 Q110 106 119 111 Q119 118 110 120 Q101 118 101 111 Z', fill: 'ink' },
    { d: ellipse(107, 112, 2, 1), fill: 'white', opacity: 0.5 },
    { d: 'M110 120 L110 124', fill: 'none', stroke: 'ink', sw: 3 },
    { d: 'M110 124 Q104 130 98 126', fill: 'none', stroke: 'ink', sw: 3 },
    { d: 'M110 124 Q116 130 122 126', fill: 'none', stroke: 'ink', sw: 3 },
    { d: 'M150 160 L194 118', fill: 'none', stroke: 'ink', sw: 4.5 },
    { d: 'M158 166 L202 128', fill: 'none', stroke: 'ink', sw: 4.5 },
    inkShape(
      'M72 162 Q110 174 148 162 L140 190 Q110 198 80 190 Z',
      'white',
      'ink',
      4.5,
    ),
    { d: 'M78 174 Q110 184 142 174', fill: 'none', stroke: 'amber', sw: 4 },
    { d: 'M78 160 Q88 148 98 158 Q108 168 118 156 Q128 146 140 158', fill: 'none', stroke: 'amber', sw: 4.5 },
    inkShape(
      'M62 164 C58 172 62 180 72 180 C80 180 84 172 80 164 C76 158 66 158 62 164 Z',
      'coatDark',
      'ink',
      4,
    ),
    inkShape(
      'M158 164 C162 172 158 180 148 180 C140 180 136 172 140 164 C144 158 154 158 158 164 Z',
      'coatDark',
      'ink',
      4,
    ),
  ],
};

export function animalPalette(id: AnimalId): Record<string, string> {
  return { ...BASE, ...ANIMAL_COLORS[id] };
}

function resolveColor(palette: Record<string, string>, token?: string): string {
  if (!token || token === 'none') return 'none';
  return palette[token] ?? token;
}

/** 生成 DOM 内联 SVG 字符串 */
export function animalSvg(id: AnimalId): string {
  const palette = animalPalette(id);
  const shapes = ART[id]
    .map((shape) => {
      const fill = resolveColor(palette, shape.fill ?? 'none');
      const attrs = [`d="${shape.d}"`, `fill="${fill}"`];
      if (shape.stroke) {
        attrs.push(
          `stroke="${resolveColor(palette, shape.stroke)}"`,
          `stroke-width="${shape.sw ?? 4}"`,
          'stroke-linecap="round"',
          'stroke-linejoin="round"',
        );
      }
      if (shape.dash) attrs.push(`stroke-dasharray="${shape.dash}"`);
      if (shape.opacity !== undefined) attrs.push(`opacity="${shape.opacity}"`);
      return `<path ${attrs.join(' ')}/>`;
    })
    .join('');
  return `<svg viewBox="0 0 220 220" aria-hidden="true" focusable="false">${shapes}</svg>`;
}

/** 用同一份路径数据在 Canvas 2D 上重绘（与 DOM 同构） */
export function drawAnimalArt(
  ctx: CanvasRenderingContext2D,
  id: AnimalId,
  x: number,
  y: number,
  size: number,
): void {
  const palette = animalPalette(id);
  const scale = size / 220;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const shape of ART[id]) {
    const path = new Path2D(shape.d);
    ctx.save();
    ctx.globalAlpha = shape.opacity ?? 1;
    const fill = resolveColor(palette, shape.fill ?? 'none');
    if (fill !== 'none') {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (shape.stroke) {
      ctx.strokeStyle = resolveColor(palette, shape.stroke);
      ctx.lineWidth = shape.sw ?? 4;
      ctx.setLineDash(shape.dash ? shape.dash.split(' ').map(Number) : []);
      ctx.stroke(path);
    }
    ctx.restore();
  }
  ctx.restore();
}
