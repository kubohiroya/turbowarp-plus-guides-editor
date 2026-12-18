import {figures} from '../story/figures.ts';

type Text = (s: string, x: number, y: number, size: number, color?: string, weight?: number) => string;
export type Figure = {
  title: string;
  type: 'flow' | 'compare' | 'branch' | 'merge';
  cards: readonly [readonly [string, string], readonly [string, string], readonly [string, string]];
};

const arrow = (shaft: string, head: string) =>
  '<path d="' + shaft + ' ' + head + '" fill="none" stroke="#5755c2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
const down = (x: number, y: number) => arrow('M' + x + ' ' + y + 'v17', 'm-5-5 5 5 5-5');
const fit = (s: string, width: number, max: number) =>
  Math.min(max, Math.floor(width / Array.from(s).reduce((sum, c) => sum + (c.codePointAt(0)! > 255 ? 1 : 0.62), 0)));

export function stageFigure(id: string, lesson: string, text: Text) {
  const figure: Figure | undefined = (figures as Record<string, Figure>)[id];
  if (!figure) throw new Error('Missing figure: ' + id);
  const {title, type, cards} = figure;
  const colors = ['#5156ba', '#3173a0', '#147963'];
  const card = (index: number, x: number, y: number, width: number) => {
    const [label, detail] = cards[index];
    const color = colors[index];
    return '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="57" rx="10" fill="white" stroke="#c9d4e6"/>' +
      '<rect x="' + x + '" y="' + (y + 7) + '" width="5" height="43" rx="2" fill="' + color + '"/>' +
      text(label, x + 15, y + 23, fit(label, width - 28, 18), color, 700) +
      text(detail, x + 15, y + 45, fit(detail, width - 28, 15), '#263454', 500);
  };

  let layout;
  if (type === 'branch') {
    layout = card(0, 115, 112, 250) + card(1, 19, 241, 211) + card(2, 250, 241, 211) +
      arrow('M240 169v38H125v25', 'm-5-5 5 5 5-5') + arrow('M240 207h116v25', 'm-5-5 5 5 5-5');
  } else if (type === 'merge') {
    layout = card(0, 19, 112, 211) + card(1, 250, 112, 211) + card(2, 115, 241, 250) +
      arrow('M125 169v36h115v27', 'm-5-5 5 5 5-5') + arrow('M356 169v36H240', '');
  } else {
    layout = cards.map((_, i) => card(i, 29, 102 + i * 77, 422)).join('');
    if (type === 'flow') layout += down(240, 160) + down(240, 237);
  }
  return '<rect width="480" height="360" fill="#edf3fb"/><rect width="480" height="79" fill="#28365d"/>' +
    text(lesson, 19, 29, fit(lesson, 442, 12), '#dbe4ff', 600) +
    text(title, 19, 59, fit(title, 442, 23), 'white', 700) + layout +
    text('ステージをクリックして進む　Space で一時停止・再生', 19, 348, 12, '#53617e', 500);
}
