export function isBlankKitchenField(value: unknown): boolean {
  if (typeof value !== 'string') {
    return true;
  }

  const text = value.trim();
  if (!text) {
    return true;
  }

  return /^(n\/a|na|none|-)$/i.test(text) || /added in recipes|added into recipes|don't have fillings|dont have fillings|check recipe details/i.test(text);
}

export interface KitchenOption {
  name: string;
  details: string[];
  ingredients: string[];
  making: string[];
}

export interface WorkflowStep {
  title: string;
  detail: string;
}

function cleanLine(line: string): string {
  return line
    .replace(/\d\uFE0F?\u20E3/g, '')
    .replace(/[\uFE0F\u20E3☐☑✅▢■□▪▫]/g, '')
    .replace(/^[•✔⭐❄🥪🥤⏱|_ \t-]+/u, '')
    .replace(/^o\s+/i, '')
    .replace(/^[0-9]+[.)]\s*/u, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitProcess(lines: string[]): { ingredients: string[]; making: string[] } {
  const ingredients: string[] = [];
  const making: string[] = [];
  let mode: 'none' | 'ing' | 'prep' = 'none';

  for (const line of lines) {
    if (/^ingredients/i.test(line)) {
      mode = 'ing';
      continue;
    }
    if (/^(preparation|method|making|workflow)/i.test(line)) {
      mode = 'prep';
      continue;
    }
    if (mode === 'ing') {
      ingredients.push(line);
    } else if (mode === 'prep') {
      making.push(line);
    } else {
      making.push(line);
    }
  }

  return { ingredients, making };
}

function toOption(name: string, detailLines: string[]): KitchenOption {
  const process = splitProcess(detailLines);
  return {
    name,
    details: detailLines,
    ingredients: process.ingredients,
    making: process.making,
  };
}

export function parseOptionCards(text: unknown): KitchenOption[] {
  if (isBlankKitchenField(text)) {
    return [];
  }

  const cleaned = String(text).replace(/\r/g, '').trim();

  if (!cleaned.includes('\n') && cleaned.length < 180) {
    return cleaned
      .split(/,|•|\+/)
      .map((part) => part.trim())
      .filter((part) => part.length > 1)
      .map((name) => toOption(name, []));
  }

  const numbered = cleaned
    .split(/\n(?=\s*\d+\.\s)/)
    .map((block) => block.trim())
    .filter((block) => /^\d+\./.test(block));

  if (numbered.length >= 2) {
    return numbered.map((block) => {
      const lines = block
        .split('\n')
        .map((line) => cleanLine(line))
        .filter((line) => line.length > 1 && !/^_{4,}/.test(line));
      return toOption(lines[0] ?? 'Option', lines.slice(1).slice(0, 20));
    });
  }

  const groups = cleaned.split(/_{8,}/).map((block) => block.trim()).filter(Boolean);
  if (groups.length >= 2) {
    return groups.slice(0, 24).map((block) => {
      const lines = block
        .split('\n')
        .map((line) => cleanLine(line))
        .filter((line) => line.length > 1);
      return toOption(lines[0] ?? 'Option', lines.slice(1).slice(0, 20));
    });
  }

  const bullets = cleaned
    .split('\n')
    .map((line) => cleanLine(line))
    .filter((line) => line.length > 1 && !/^_{4,}/.test(line));

  if (bullets.length === 0) {
    return [];
  }

  return [toOption(bullets[0], bullets.slice(1, 12))];
}

export function parseMethodSteps(text: unknown): WorkflowStep[] {
  if (isBlankKitchenField(text)) {
    return [];
  }

  const source = String(text);
  const numbered = [...source.matchAll(/(?:^|\n)\s*(?:\d+\uFE0F?\u20E3|\d+[.)])\s*([^\n]+)/gu)];
  if (numbered.length >= 2) {
    return numbered
      .map((match, index) => ({
        title: `Step ${index + 1}`,
        detail: cleanLine(match[1] ?? ''),
      }))
      .filter((step) => step.detail.length > 1)
      .slice(0, 12);
  }

  return source
    .split('\n')
    .map((line) => cleanLine(line))
    .filter((line) => line.length > 2 && !/^_{4,}/.test(line) && !/^=+$/.test(line))
    .slice(0, 10)
    .map((detail, index) => ({ title: `Step ${index + 1}`, detail }));
}

export function parseAssemblyWorkflow(methodText: unknown): WorkflowStep[] {
  if (isBlankKitchenField(methodText)) {
    return [];
  }

  const source = String(methodText);
  const marker = source.search(/assembly|standard .*workflow|typical caf[eé] workflow/i);
  const slice = marker >= 0 ? source.slice(marker) : source;
  const fromSlice = parseMethodSteps(slice);
  if (fromSlice.length >= 2) {
    return fromSlice;
  }

  return parseMethodSteps(source);
}

function normalizeMatch(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function matchKitchenOption(
  options: KitchenOption[],
  recipeName: string,
  sourceValue: string
): KitchenOption | null {
  if (sourceValue && !options.length) {
    return { name: sourceValue, details: [], ingredients: [], making: [] };
  }

  const haystacks = [recipeName, sourceValue].filter(Boolean);
  let best: KitchenOption | null = null;
  let bestScore = 0;

  for (const option of options) {
    const optionName = normalizeMatch(option.name);
    if (!optionName) {
      continue;
    }

    let score = 0;
    for (const hay of haystacks) {
      const target = normalizeMatch(hay);
      if (!target) {
        continue;
      }
      if (target.includes(optionName) || optionName.includes(target)) {
        score = Math.max(score, 100);
        continue;
      }

      const tokens = optionName.split(' ').filter((token) => token.length > 2);
      const hits = tokens.filter((token) => target.includes(token)).length;
      score = Math.max(score, hits);
    }

    if (score > bestScore) {
      bestScore = score;
      best = option;
    }
  }

  if (best && bestScore >= 1) {
    return {
      name: sourceValue || best.name,
      details: best.details,
      ingredients: best.ingredients,
      making: best.making,
    };
  }

  if (sourceValue) {
    return { name: sourceValue, details: [], ingredients: [], making: [] };
  }

  return null;
}

export function extractTips(methodText: unknown, note: unknown): string[] {
  const tips: string[] = [];
  const noteText = typeof note === 'string' ? note.trim() : '';

  if (typeof methodText === 'string') {
    for (const line of methodText.split('\n')) {
      const trimmed = line.trim();
      if (trimmed.startsWith('✔') || /^tip/i.test(trimmed)) {
        const tip = cleanLine(trimmed);
        if (tip.length > 2) {
          tips.push(tip);
        }
      }
    }
  }

  return [...new Set(tips)].slice(0, 8);
}

export function recipeSourceValue(sources: unknown, key: 'sauce' | 'filling'): string {
  if (!sources || typeof sources !== 'object') {
    return '';
  }

  const value = (sources as Record<string, unknown>)[key];
  if (typeof value !== 'string') {
    return '';
  }

  const text = value.trim();
  return isBlankKitchenField(text) ? '' : text;
}
