import { describe, it, expect } from 'vitest';
import {
  escapeRegex,
  parsePositiveInt,
  parseOptionalInt,
  isValidObjectId,
  extractPrices,
  extractPrice,
  unitPriceForSize,
  parseDataImage,
} from '../../src/utils/query';

describe('query utilities', () => {
  // --------------------------------------------------
  // escapeRegex
  // --------------------------------------------------

  describe('escapeRegex', () => {
    it('should escape regex special characters', () => {
      const input = 'pizza.*(large)+';

      const result = escapeRegex(input);

      expect(result).toBe('pizza\\.\\*\\(large\\)\\+');
    });

    it('should return normal text unchanged', () => {
      expect(escapeRegex('pizza chicken')).toBe('pizza chicken');
    });

    it('should escape brackets and other regex characters', () => {
      const input = '[pizza] {large} ^test$';

      const result = escapeRegex(input);

      expect(result).toBe('\\[pizza\\] \\{large\\} \\^test\\$');
    });

    it('should escape question marks and backslashes', () => {
      expect(escapeRegex('what?\\')).toBe('what\\?\\\\');
    });
  });

  // --------------------------------------------------
  // parsePositiveInt
  // --------------------------------------------------

  describe('parsePositiveInt', () => {
    it('should parse a positive integer', () => {
      expect(parsePositiveInt('10', 1, 50)).toBe(10);
    });

    it('should use fallback when value is less than 1', () => {
      expect(parsePositiveInt('0', 20, 50)).toBe(20);
    });

    it('should use fallback for negative values', () => {
      expect(parsePositiveInt('-5', 20, 50)).toBe(20);
    });

    it('should use fallback for invalid values', () => {
      expect(parsePositiveInt('abc', 20, 50)).toBe(20);
    });

    it('should use fallback for null', () => {
      expect(parsePositiveInt(null, 20, 50)).toBe(20);
    });

    it('should use fallback for undefined', () => {
      expect(parsePositiveInt(undefined, 20, 50)).toBe(20);
    });

    it('should limit the value to max', () => {
      expect(parsePositiveInt('100', 20, 50)).toBe(50);
    });

    it('should parse numeric values', () => {
      expect(parsePositiveInt(25, 20, 50)).toBe(25);
    });

    it('should truncate decimals via parseInt', () => {
      expect(parsePositiveInt('10.9', 1, 50)).toBe(10);
    });
  });

  // --------------------------------------------------
  // parseOptionalInt
  // --------------------------------------------------

  describe('parseOptionalInt', () => {
    it('should return null for null', () => {
      expect(parseOptionalInt(null, 100)).toBeNull();
    });

    it('should return null for undefined', () => {
      expect(parseOptionalInt(undefined, 100)).toBeNull();
    });

    it('should return null for empty string', () => {
      expect(parseOptionalInt('', 100)).toBeNull();
    });

    it('should parse a positive integer', () => {
      expect(parseOptionalInt('25', 100)).toBe(25);
    });

    it('should allow zero', () => {
      expect(parseOptionalInt('0', 100)).toBe(0);
    });

    it('should return null for negative values', () => {
      expect(parseOptionalInt('-5', 100)).toBeNull();
    });

    it('should return null for invalid values', () => {
      expect(parseOptionalInt('abc', 100)).toBeNull();
    });

    it('should limit the value to max', () => {
      expect(parseOptionalInt('200', 100)).toBe(100);
    });
  });

  // --------------------------------------------------
  // isValidObjectId
  // --------------------------------------------------

  describe('isValidObjectId', () => {
    it('should accept a valid 24-character hexadecimal ObjectId', () => {
      expect(isValidObjectId('507f1f77bcf86cd799439011')).toBe(true);
    });

    it('should accept uppercase hexadecimal characters', () => {
      expect(isValidObjectId('507F1F77BCF86CD799439011')).toBe(true);
    });

    it('should reject an ObjectId shorter than 24 characters', () => {
      expect(isValidObjectId('507f1f77bcf86cd79943901')).toBe(false);
    });

    it('should reject an ObjectId longer than 24 characters', () => {
      expect(isValidObjectId('507f1f77bcf86cd7994390111')).toBe(false);
    });

    it('should reject non-hexadecimal characters', () => {
      expect(isValidObjectId('507f1f77bcf86cd79943901z')).toBe(false);
    });

    it('should reject an empty string', () => {
      expect(isValidObjectId('')).toBe(false);
    });
  });

  // --------------------------------------------------
  // extractPrices
  // --------------------------------------------------

  describe('extractPrices', () => {
    it('should extract regular price from a number', () => {
      expect(extractPrices(250)).toEqual({
        regular: 250,
        large: null,
      });
    });

    it('should extract regular and large prices from an object', () => {
      expect(
        extractPrices({
          regular: 250,
          large: 350,
        }),
      ).toEqual({
        regular: 250,
        large: 350,
      });
    });

    it('should support capitalized Regular and Large properties', () => {
      expect(
        extractPrices({
          Regular: 250,
          Large: 350,
        }),
      ).toEqual({
        regular: 250,
        large: 350,
      });
    });

    it('should prefer lowercase properties', () => {
      expect(
        extractPrices({
          regular: 250,
          Regular: 300,
          large: 350,
          Large: 400,
        }),
      ).toEqual({
        regular: 250,
        large: 350,
      });
    });

    it('should return null prices for invalid input', () => {
      expect(extractPrices(null)).toEqual({
        regular: null,
        large: null,
      });
    });

    it('should return null prices for an invalid string', () => {
      expect(extractPrices('invalid')).toEqual({
        regular: null,
        large: null,
      });
    });

    it('should convert numeric strings to numbers', () => {
      expect(
        extractPrices({
          regular: '250',
          large: '350',
        }),
      ).toEqual({
        regular: 250,
        large: 350,
      });
    });
  });

  // --------------------------------------------------
  // extractPrice
  // --------------------------------------------------

  describe('extractPrice', () => {
    it('should return the regular price from a number', () => {
      expect(extractPrice(250)).toBe(250);
    });

    it('should return the regular price from a price object', () => {
      expect(
        extractPrice({
          regular: 250,
          large: 350,
        }),
      ).toBe(250);
    });

    it('should return null when regular price is missing', () => {
      expect(
        extractPrice({
          large: 350,
        }),
      ).toBeNull();
    });
  });

  // --------------------------------------------------
  // unitPriceForSize
  // --------------------------------------------------

  describe('unitPriceForSize', () => {
    it('should return regular price for regular size', () => {
      expect(
        unitPriceForSize(
          {
            regular: 250,
            large: 350,
          },
          'regular',
        ),
      ).toBe(250);
    });

    it('should return large price for large size', () => {
      expect(
        unitPriceForSize(
          {
            regular: 250,
            large: 350,
          },
          'large',
        ),
      ).toBe(350);
    });

    it('should fall back to regular price when large price is missing', () => {
      expect(
        unitPriceForSize(
          {
            regular: 250,
            large: null,
          },
          'large',
        ),
      ).toBe(250);
    });

    it('should return regular price when price is a number', () => {
      expect(unitPriceForSize(250, 'regular')).toBe(250);
    });

    it('should also fall back to regular price for large size when only one price exists', () => {
      expect(unitPriceForSize(250, 'large')).toBe(250);
    });

    it('should return null when no valid price exists', () => {
      expect(
        unitPriceForSize(
          {
            regular: null,
            large: null,
          },
          'regular',
        ),
      ).toBeNull();
    });
  });

  // --------------------------------------------------
  // parseDataImage
  // --------------------------------------------------

  describe('parseDataImage', () => {
    it('should parse a valid JPEG data image', () => {
      const result = parseDataImage(
        'data:image/jpeg;base64,aGVsbG8=',
      );

      expect(result).not.toBeNull();
      expect(result?.mime).toBe('image/jpeg');
      expect(result?.buffer.toString()).toBe('hello');
    });

    it('should parse a valid PNG data image', () => {
      const result = parseDataImage(
        'data:image/png;base64,aGVsbG8=',
      );

      expect(result).not.toBeNull();
      expect(result?.mime).toBe('image/png');
      expect(result?.buffer.toString()).toBe('hello');
    });

    it('should normalize image/jpg to image/jpeg', () => {
      const result = parseDataImage(
        'data:image/jpg;base64,aGVsbG8=',
      );

      expect(result).not.toBeNull();
      expect(result?.mime).toBe('image/jpeg');
    });

    it('should reject an invalid data URI', () => {
      expect(parseDataImage('not-an-image')).toBeNull();
    });

    it('should reject an unsupported image type', () => {
      expect(
        parseDataImage('data:image/svg+xml;base64,aGVsbG8='),
      ).toBeNull();
    });

    it('should reject an empty image payload', () => {
      expect(parseDataImage('data:image/png;base64,')).toBeNull();
    });

    it('should parse webp and gif data images', () => {
      expect(parseDataImage('data:image/webp;base64,aGVsbG8=')?.mime).toBe('image/webp');
      expect(parseDataImage('data:image/gif;base64,aGVsbG8=')?.mime).toBe('image/gif');
    });
  });
});