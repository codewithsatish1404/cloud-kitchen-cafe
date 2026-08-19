import { describe, expect, it } from 'vitest';
import {
  extractTips,
  isBlankKitchenField,
  matchKitchenOption,
  parseAssemblyWorkflow,
  parseOptionCards,
  recipeSourceValue,
} from '../../src/utils/kitchen';

describe('kitchen utilities', () => {
  describe('isBlankKitchenField', () => {
    it('treats non-strings as blank', () => {
      expect(isBlankKitchenField(null)).toBe(true);
      expect(isBlankKitchenField(12)).toBe(true);
    });

    it('treats empty and placeholder text as blank', () => {
      expect(isBlankKitchenField('  ')).toBe(true);
      expect(isBlankKitchenField('n/a')).toBe(true);
      expect(isBlankKitchenField('None')).toBe(true);
      expect(isBlankKitchenField('-')).toBe(true);
      expect(isBlankKitchenField("don't have fillings")).toBe(true);
    });

    it('keeps real sauce or filling names', () => {
      expect(isBlankKitchenField('Garlic mayo')).toBe(false);
    });
  });

  describe('parseOptionCards', () => {
    it('returns nothing for blank kitchen text', () => {
      expect(parseOptionCards('n/a')).toEqual([]);
    });

    it('splits a short comma-separated list into named options', () => {
      const options = parseOptionCards('Mayo, Peri peri, Garlic');
      expect(options.map((item) => item.name)).toEqual(['Mayo', 'Peri peri', 'Garlic']);
    });
  });

  describe('parseAssemblyWorkflow', () => {
    it('reads numbered assembly steps', () => {
      const steps = parseAssemblyWorkflow('1. Toast bun\n2. Add patty\n3. Serve');
      expect(steps.length).toBeGreaterThanOrEqual(2);
      expect(steps[0]?.detail.toLowerCase()).toContain('toast');
    });
  });

  describe('matchKitchenOption', () => {
    it('matches a recipe name to a sauce option', () => {
      const options = parseOptionCards('Garlic mayo, Sweet chilli');
      const match = matchKitchenOption(options, 'Chicken Garlic Sandwich', 'Garlic mayo');
      expect(match?.name).toBe('Garlic mayo');
    });

    it('returns the source name when there are no option cards', () => {
      const match = matchKitchenOption([], 'Burger', 'House sauce');
      expect(match).toEqual({ name: 'House sauce', details: [], ingredients: [], making: [] });
    });
  });

  describe('extractTips', () => {
    it('collects tip lines from method text', () => {
      const tips = extractTips('Toast the bun\n✔ Keep sauce cold\nTip: serve immediately', '');
      expect(tips.some((tip) => /sauce/i.test(tip))).toBe(true);
    });
  });

  describe('recipeSourceValue', () => {
    it('returns a real sauce name', () => {
      expect(recipeSourceValue({ sauce: 'Mint chutney', filling: 'n/a' }, 'sauce')).toBe('Mint chutney');
    });

    it('returns empty for blank filling placeholders', () => {
      expect(recipeSourceValue({ sauce: 'Mayo', filling: 'none' }, 'filling')).toBe('');
    });
  });
});
