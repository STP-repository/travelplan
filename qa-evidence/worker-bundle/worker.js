var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/qrcode/lib/can-promise.js
var require_can_promise = __commonJS({
  "node_modules/qrcode/lib/can-promise.js"(exports, module) {
    module.exports = function() {
      return typeof Promise === "function" && Promise.prototype && Promise.prototype.then;
    };
  }
});

// node_modules/qrcode/lib/core/utils.js
var require_utils = __commonJS({
  "node_modules/qrcode/lib/core/utils.js"(exports) {
    var toSJISFunction;
    var CODEWORDS_COUNT = [
      0,
      // Not used
      26,
      44,
      70,
      100,
      134,
      172,
      196,
      242,
      292,
      346,
      404,
      466,
      532,
      581,
      655,
      733,
      815,
      901,
      991,
      1085,
      1156,
      1258,
      1364,
      1474,
      1588,
      1706,
      1828,
      1921,
      2051,
      2185,
      2323,
      2465,
      2611,
      2761,
      2876,
      3034,
      3196,
      3362,
      3532,
      3706
    ];
    exports.getSymbolSize = /* @__PURE__ */ __name(function getSymbolSize(version) {
      if (!version) throw new Error('"version" cannot be null or undefined');
      if (version < 1 || version > 40) throw new Error('"version" should be in range from 1 to 40');
      return version * 4 + 17;
    }, "getSymbolSize");
    exports.getSymbolTotalCodewords = /* @__PURE__ */ __name(function getSymbolTotalCodewords(version) {
      return CODEWORDS_COUNT[version];
    }, "getSymbolTotalCodewords");
    exports.getBCHDigit = function(data) {
      let digit = 0;
      while (data !== 0) {
        digit++;
        data >>>= 1;
      }
      return digit;
    };
    exports.setToSJISFunction = /* @__PURE__ */ __name(function setToSJISFunction(f) {
      if (typeof f !== "function") {
        throw new Error('"toSJISFunc" is not a valid function.');
      }
      toSJISFunction = f;
    }, "setToSJISFunction");
    exports.isKanjiModeEnabled = function() {
      return typeof toSJISFunction !== "undefined";
    };
    exports.toSJIS = /* @__PURE__ */ __name(function toSJIS(kanji) {
      return toSJISFunction(kanji);
    }, "toSJIS");
  }
});

// node_modules/qrcode/lib/core/error-correction-level.js
var require_error_correction_level = __commonJS({
  "node_modules/qrcode/lib/core/error-correction-level.js"(exports) {
    exports.L = { bit: 1 };
    exports.M = { bit: 0 };
    exports.Q = { bit: 3 };
    exports.H = { bit: 2 };
    function fromString(string3) {
      if (typeof string3 !== "string") {
        throw new Error("Param is not a string");
      }
      const lcStr = string3.toLowerCase();
      switch (lcStr) {
        case "l":
        case "low":
          return exports.L;
        case "m":
        case "medium":
          return exports.M;
        case "q":
        case "quartile":
          return exports.Q;
        case "h":
        case "high":
          return exports.H;
        default:
          throw new Error("Unknown EC Level: " + string3);
      }
    }
    __name(fromString, "fromString");
    exports.isValid = /* @__PURE__ */ __name(function isValid(level) {
      return level && typeof level.bit !== "undefined" && level.bit >= 0 && level.bit < 4;
    }, "isValid");
    exports.from = /* @__PURE__ */ __name(function from(value, defaultValue) {
      if (exports.isValid(value)) {
        return value;
      }
      try {
        return fromString(value);
      } catch (e) {
        return defaultValue;
      }
    }, "from");
  }
});

// node_modules/qrcode/lib/core/bit-buffer.js
var require_bit_buffer = __commonJS({
  "node_modules/qrcode/lib/core/bit-buffer.js"(exports, module) {
    function BitBuffer() {
      this.buffer = [];
      this.length = 0;
    }
    __name(BitBuffer, "BitBuffer");
    BitBuffer.prototype = {
      get: /* @__PURE__ */ __name(function(index) {
        const bufIndex = Math.floor(index / 8);
        return (this.buffer[bufIndex] >>> 7 - index % 8 & 1) === 1;
      }, "get"),
      put: /* @__PURE__ */ __name(function(num, length) {
        for (let i = 0; i < length; i++) {
          this.putBit((num >>> length - i - 1 & 1) === 1);
        }
      }, "put"),
      getLengthInBits: /* @__PURE__ */ __name(function() {
        return this.length;
      }, "getLengthInBits"),
      putBit: /* @__PURE__ */ __name(function(bit) {
        const bufIndex = Math.floor(this.length / 8);
        if (this.buffer.length <= bufIndex) {
          this.buffer.push(0);
        }
        if (bit) {
          this.buffer[bufIndex] |= 128 >>> this.length % 8;
        }
        this.length++;
      }, "putBit")
    };
    module.exports = BitBuffer;
  }
});

// node_modules/qrcode/lib/core/bit-matrix.js
var require_bit_matrix = __commonJS({
  "node_modules/qrcode/lib/core/bit-matrix.js"(exports, module) {
    function BitMatrix(size) {
      if (!size || size < 1) {
        throw new Error("BitMatrix size must be defined and greater than 0");
      }
      this.size = size;
      this.data = new Uint8Array(size * size);
      this.reservedBit = new Uint8Array(size * size);
    }
    __name(BitMatrix, "BitMatrix");
    BitMatrix.prototype.set = function(row, col, value, reserved) {
      const index = row * this.size + col;
      this.data[index] = value;
      if (reserved) this.reservedBit[index] = true;
    };
    BitMatrix.prototype.get = function(row, col) {
      return this.data[row * this.size + col];
    };
    BitMatrix.prototype.xor = function(row, col, value) {
      this.data[row * this.size + col] ^= value;
    };
    BitMatrix.prototype.isReserved = function(row, col) {
      return this.reservedBit[row * this.size + col];
    };
    module.exports = BitMatrix;
  }
});

// node_modules/qrcode/lib/core/alignment-pattern.js
var require_alignment_pattern = __commonJS({
  "node_modules/qrcode/lib/core/alignment-pattern.js"(exports) {
    var getSymbolSize = require_utils().getSymbolSize;
    exports.getRowColCoords = /* @__PURE__ */ __name(function getRowColCoords(version) {
      if (version === 1) return [];
      const posCount = Math.floor(version / 7) + 2;
      const size = getSymbolSize(version);
      const intervals = size === 145 ? 26 : Math.ceil((size - 13) / (2 * posCount - 2)) * 2;
      const positions = [size - 7];
      for (let i = 1; i < posCount - 1; i++) {
        positions[i] = positions[i - 1] - intervals;
      }
      positions.push(6);
      return positions.reverse();
    }, "getRowColCoords");
    exports.getPositions = /* @__PURE__ */ __name(function getPositions(version) {
      const coords = [];
      const pos = exports.getRowColCoords(version);
      const posLength = pos.length;
      for (let i = 0; i < posLength; i++) {
        for (let j = 0; j < posLength; j++) {
          if (i === 0 && j === 0 || // top-left
          i === 0 && j === posLength - 1 || // bottom-left
          i === posLength - 1 && j === 0) {
            continue;
          }
          coords.push([pos[i], pos[j]]);
        }
      }
      return coords;
    }, "getPositions");
  }
});

// node_modules/qrcode/lib/core/finder-pattern.js
var require_finder_pattern = __commonJS({
  "node_modules/qrcode/lib/core/finder-pattern.js"(exports) {
    var getSymbolSize = require_utils().getSymbolSize;
    var FINDER_PATTERN_SIZE = 7;
    exports.getPositions = /* @__PURE__ */ __name(function getPositions(version) {
      const size = getSymbolSize(version);
      return [
        // top-left
        [0, 0],
        // top-right
        [size - FINDER_PATTERN_SIZE, 0],
        // bottom-left
        [0, size - FINDER_PATTERN_SIZE]
      ];
    }, "getPositions");
  }
});

// node_modules/qrcode/lib/core/mask-pattern.js
var require_mask_pattern = __commonJS({
  "node_modules/qrcode/lib/core/mask-pattern.js"(exports) {
    exports.Patterns = {
      PATTERN000: 0,
      PATTERN001: 1,
      PATTERN010: 2,
      PATTERN011: 3,
      PATTERN100: 4,
      PATTERN101: 5,
      PATTERN110: 6,
      PATTERN111: 7
    };
    var PenaltyScores = {
      N1: 3,
      N2: 3,
      N3: 40,
      N4: 10
    };
    exports.isValid = /* @__PURE__ */ __name(function isValid(mask) {
      return mask != null && mask !== "" && !isNaN(mask) && mask >= 0 && mask <= 7;
    }, "isValid");
    exports.from = /* @__PURE__ */ __name(function from(value) {
      return exports.isValid(value) ? parseInt(value, 10) : void 0;
    }, "from");
    exports.getPenaltyN1 = /* @__PURE__ */ __name(function getPenaltyN1(data) {
      const size = data.size;
      let points = 0;
      let sameCountCol = 0;
      let sameCountRow = 0;
      let lastCol = null;
      let lastRow = null;
      for (let row = 0; row < size; row++) {
        sameCountCol = sameCountRow = 0;
        lastCol = lastRow = null;
        for (let col = 0; col < size; col++) {
          let module2 = data.get(row, col);
          if (module2 === lastCol) {
            sameCountCol++;
          } else {
            if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
            lastCol = module2;
            sameCountCol = 1;
          }
          module2 = data.get(col, row);
          if (module2 === lastRow) {
            sameCountRow++;
          } else {
            if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
            lastRow = module2;
            sameCountRow = 1;
          }
        }
        if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
        if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
      }
      return points;
    }, "getPenaltyN1");
    exports.getPenaltyN2 = /* @__PURE__ */ __name(function getPenaltyN2(data) {
      const size = data.size;
      let points = 0;
      for (let row = 0; row < size - 1; row++) {
        for (let col = 0; col < size - 1; col++) {
          const last = data.get(row, col) + data.get(row, col + 1) + data.get(row + 1, col) + data.get(row + 1, col + 1);
          if (last === 4 || last === 0) points++;
        }
      }
      return points * PenaltyScores.N2;
    }, "getPenaltyN2");
    exports.getPenaltyN3 = /* @__PURE__ */ __name(function getPenaltyN3(data) {
      const size = data.size;
      let points = 0;
      let bitsCol = 0;
      let bitsRow = 0;
      for (let row = 0; row < size; row++) {
        bitsCol = bitsRow = 0;
        for (let col = 0; col < size; col++) {
          bitsCol = bitsCol << 1 & 2047 | data.get(row, col);
          if (col >= 10 && (bitsCol === 1488 || bitsCol === 93)) points++;
          bitsRow = bitsRow << 1 & 2047 | data.get(col, row);
          if (col >= 10 && (bitsRow === 1488 || bitsRow === 93)) points++;
        }
      }
      return points * PenaltyScores.N3;
    }, "getPenaltyN3");
    exports.getPenaltyN4 = /* @__PURE__ */ __name(function getPenaltyN4(data) {
      let darkCount = 0;
      const modulesCount = data.data.length;
      for (let i = 0; i < modulesCount; i++) darkCount += data.data[i];
      const k = Math.abs(Math.ceil(darkCount * 100 / modulesCount / 5) - 10);
      return k * PenaltyScores.N4;
    }, "getPenaltyN4");
    function getMaskAt(maskPattern, i, j) {
      switch (maskPattern) {
        case exports.Patterns.PATTERN000:
          return (i + j) % 2 === 0;
        case exports.Patterns.PATTERN001:
          return i % 2 === 0;
        case exports.Patterns.PATTERN010:
          return j % 3 === 0;
        case exports.Patterns.PATTERN011:
          return (i + j) % 3 === 0;
        case exports.Patterns.PATTERN100:
          return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
        case exports.Patterns.PATTERN101:
          return i * j % 2 + i * j % 3 === 0;
        case exports.Patterns.PATTERN110:
          return (i * j % 2 + i * j % 3) % 2 === 0;
        case exports.Patterns.PATTERN111:
          return (i * j % 3 + (i + j) % 2) % 2 === 0;
        default:
          throw new Error("bad maskPattern:" + maskPattern);
      }
    }
    __name(getMaskAt, "getMaskAt");
    exports.applyMask = /* @__PURE__ */ __name(function applyMask(pattern, data) {
      const size = data.size;
      for (let col = 0; col < size; col++) {
        for (let row = 0; row < size; row++) {
          if (data.isReserved(row, col)) continue;
          data.xor(row, col, getMaskAt(pattern, row, col));
        }
      }
    }, "applyMask");
    exports.getBestMask = /* @__PURE__ */ __name(function getBestMask(data, setupFormatFunc) {
      const numPatterns = Object.keys(exports.Patterns).length;
      let bestPattern = 0;
      let lowerPenalty = Infinity;
      for (let p = 0; p < numPatterns; p++) {
        setupFormatFunc(p);
        exports.applyMask(p, data);
        const penalty = exports.getPenaltyN1(data) + exports.getPenaltyN2(data) + exports.getPenaltyN3(data) + exports.getPenaltyN4(data);
        exports.applyMask(p, data);
        if (penalty < lowerPenalty) {
          lowerPenalty = penalty;
          bestPattern = p;
        }
      }
      return bestPattern;
    }, "getBestMask");
  }
});

// node_modules/qrcode/lib/core/error-correction-code.js
var require_error_correction_code = __commonJS({
  "node_modules/qrcode/lib/core/error-correction-code.js"(exports) {
    var ECLevel = require_error_correction_level();
    var EC_BLOCKS_TABLE = [
      // L  M  Q  H
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      2,
      2,
      1,
      2,
      2,
      4,
      1,
      2,
      4,
      4,
      2,
      4,
      4,
      4,
      2,
      4,
      6,
      5,
      2,
      4,
      6,
      6,
      2,
      5,
      8,
      8,
      4,
      5,
      8,
      8,
      4,
      5,
      8,
      11,
      4,
      8,
      10,
      11,
      4,
      9,
      12,
      16,
      4,
      9,
      16,
      16,
      6,
      10,
      12,
      18,
      6,
      10,
      17,
      16,
      6,
      11,
      16,
      19,
      6,
      13,
      18,
      21,
      7,
      14,
      21,
      25,
      8,
      16,
      20,
      25,
      8,
      17,
      23,
      25,
      9,
      17,
      23,
      34,
      9,
      18,
      25,
      30,
      10,
      20,
      27,
      32,
      12,
      21,
      29,
      35,
      12,
      23,
      34,
      37,
      12,
      25,
      34,
      40,
      13,
      26,
      35,
      42,
      14,
      28,
      38,
      45,
      15,
      29,
      40,
      48,
      16,
      31,
      43,
      51,
      17,
      33,
      45,
      54,
      18,
      35,
      48,
      57,
      19,
      37,
      51,
      60,
      19,
      38,
      53,
      63,
      20,
      40,
      56,
      66,
      21,
      43,
      59,
      70,
      22,
      45,
      62,
      74,
      24,
      47,
      65,
      77,
      25,
      49,
      68,
      81
    ];
    var EC_CODEWORDS_TABLE = [
      // L  M  Q  H
      7,
      10,
      13,
      17,
      10,
      16,
      22,
      28,
      15,
      26,
      36,
      44,
      20,
      36,
      52,
      64,
      26,
      48,
      72,
      88,
      36,
      64,
      96,
      112,
      40,
      72,
      108,
      130,
      48,
      88,
      132,
      156,
      60,
      110,
      160,
      192,
      72,
      130,
      192,
      224,
      80,
      150,
      224,
      264,
      96,
      176,
      260,
      308,
      104,
      198,
      288,
      352,
      120,
      216,
      320,
      384,
      132,
      240,
      360,
      432,
      144,
      280,
      408,
      480,
      168,
      308,
      448,
      532,
      180,
      338,
      504,
      588,
      196,
      364,
      546,
      650,
      224,
      416,
      600,
      700,
      224,
      442,
      644,
      750,
      252,
      476,
      690,
      816,
      270,
      504,
      750,
      900,
      300,
      560,
      810,
      960,
      312,
      588,
      870,
      1050,
      336,
      644,
      952,
      1110,
      360,
      700,
      1020,
      1200,
      390,
      728,
      1050,
      1260,
      420,
      784,
      1140,
      1350,
      450,
      812,
      1200,
      1440,
      480,
      868,
      1290,
      1530,
      510,
      924,
      1350,
      1620,
      540,
      980,
      1440,
      1710,
      570,
      1036,
      1530,
      1800,
      570,
      1064,
      1590,
      1890,
      600,
      1120,
      1680,
      1980,
      630,
      1204,
      1770,
      2100,
      660,
      1260,
      1860,
      2220,
      720,
      1316,
      1950,
      2310,
      750,
      1372,
      2040,
      2430
    ];
    exports.getBlocksCount = /* @__PURE__ */ __name(function getBlocksCount(version, errorCorrectionLevel) {
      switch (errorCorrectionLevel) {
        case ECLevel.L:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 0];
        case ECLevel.M:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 1];
        case ECLevel.Q:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 2];
        case ECLevel.H:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 3];
        default:
          return void 0;
      }
    }, "getBlocksCount");
    exports.getTotalCodewordsCount = /* @__PURE__ */ __name(function getTotalCodewordsCount(version, errorCorrectionLevel) {
      switch (errorCorrectionLevel) {
        case ECLevel.L:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 0];
        case ECLevel.M:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 1];
        case ECLevel.Q:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 2];
        case ECLevel.H:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 3];
        default:
          return void 0;
      }
    }, "getTotalCodewordsCount");
  }
});

// node_modules/qrcode/lib/core/galois-field.js
var require_galois_field = __commonJS({
  "node_modules/qrcode/lib/core/galois-field.js"(exports) {
    var EXP_TABLE = new Uint8Array(512);
    var LOG_TABLE = new Uint8Array(256);
    (/* @__PURE__ */ __name(function initTables() {
      let x = 1;
      for (let i = 0; i < 255; i++) {
        EXP_TABLE[i] = x;
        LOG_TABLE[x] = i;
        x <<= 1;
        if (x & 256) {
          x ^= 285;
        }
      }
      for (let i = 255; i < 512; i++) {
        EXP_TABLE[i] = EXP_TABLE[i - 255];
      }
    }, "initTables"))();
    exports.log = /* @__PURE__ */ __name(function log(n) {
      if (n < 1) throw new Error("log(" + n + ")");
      return LOG_TABLE[n];
    }, "log");
    exports.exp = /* @__PURE__ */ __name(function exp(n) {
      return EXP_TABLE[n];
    }, "exp");
    exports.mul = /* @__PURE__ */ __name(function mul(x, y) {
      if (x === 0 || y === 0) return 0;
      return EXP_TABLE[LOG_TABLE[x] + LOG_TABLE[y]];
    }, "mul");
  }
});

// node_modules/qrcode/lib/core/polynomial.js
var require_polynomial = __commonJS({
  "node_modules/qrcode/lib/core/polynomial.js"(exports) {
    var GF = require_galois_field();
    exports.mul = /* @__PURE__ */ __name(function mul(p1, p2) {
      const coeff = new Uint8Array(p1.length + p2.length - 1);
      for (let i = 0; i < p1.length; i++) {
        for (let j = 0; j < p2.length; j++) {
          coeff[i + j] ^= GF.mul(p1[i], p2[j]);
        }
      }
      return coeff;
    }, "mul");
    exports.mod = /* @__PURE__ */ __name(function mod(divident, divisor) {
      let result = new Uint8Array(divident);
      while (result.length - divisor.length >= 0) {
        const coeff = result[0];
        for (let i = 0; i < divisor.length; i++) {
          result[i] ^= GF.mul(divisor[i], coeff);
        }
        let offset = 0;
        while (offset < result.length && result[offset] === 0) offset++;
        result = result.slice(offset);
      }
      return result;
    }, "mod");
    exports.generateECPolynomial = /* @__PURE__ */ __name(function generateECPolynomial(degree) {
      let poly = new Uint8Array([1]);
      for (let i = 0; i < degree; i++) {
        poly = exports.mul(poly, new Uint8Array([1, GF.exp(i)]));
      }
      return poly;
    }, "generateECPolynomial");
  }
});

// node_modules/qrcode/lib/core/reed-solomon-encoder.js
var require_reed_solomon_encoder = __commonJS({
  "node_modules/qrcode/lib/core/reed-solomon-encoder.js"(exports, module) {
    var Polynomial = require_polynomial();
    function ReedSolomonEncoder(degree) {
      this.genPoly = void 0;
      this.degree = degree;
      if (this.degree) this.initialize(this.degree);
    }
    __name(ReedSolomonEncoder, "ReedSolomonEncoder");
    ReedSolomonEncoder.prototype.initialize = /* @__PURE__ */ __name(function initialize(degree) {
      this.degree = degree;
      this.genPoly = Polynomial.generateECPolynomial(this.degree);
    }, "initialize");
    ReedSolomonEncoder.prototype.encode = /* @__PURE__ */ __name(function encode(data) {
      if (!this.genPoly) {
        throw new Error("Encoder not initialized");
      }
      const paddedData = new Uint8Array(data.length + this.degree);
      paddedData.set(data);
      const remainder = Polynomial.mod(paddedData, this.genPoly);
      const start = this.degree - remainder.length;
      if (start > 0) {
        const buff = new Uint8Array(this.degree);
        buff.set(remainder, start);
        return buff;
      }
      return remainder;
    }, "encode");
    module.exports = ReedSolomonEncoder;
  }
});

// node_modules/qrcode/lib/core/version-check.js
var require_version_check = __commonJS({
  "node_modules/qrcode/lib/core/version-check.js"(exports) {
    exports.isValid = /* @__PURE__ */ __name(function isValid(version) {
      return !isNaN(version) && version >= 1 && version <= 40;
    }, "isValid");
  }
});

// node_modules/qrcode/lib/core/regex.js
var require_regex = __commonJS({
  "node_modules/qrcode/lib/core/regex.js"(exports) {
    var numeric = "[0-9]+";
    var alphanumeric = "[A-Z $%*+\\-./:]+";
    var kanji = "(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";
    kanji = kanji.replace(/u/g, "\\u");
    var byte = "(?:(?![A-Z0-9 $%*+\\-./:]|" + kanji + ")(?:.|[\r\n]))+";
    exports.KANJI = new RegExp(kanji, "g");
    exports.BYTE_KANJI = new RegExp("[^A-Z0-9 $%*+\\-./:]+", "g");
    exports.BYTE = new RegExp(byte, "g");
    exports.NUMERIC = new RegExp(numeric, "g");
    exports.ALPHANUMERIC = new RegExp(alphanumeric, "g");
    var TEST_KANJI = new RegExp("^" + kanji + "$");
    var TEST_NUMERIC = new RegExp("^" + numeric + "$");
    var TEST_ALPHANUMERIC = new RegExp("^[A-Z0-9 $%*+\\-./:]+$");
    exports.testKanji = /* @__PURE__ */ __name(function testKanji(str) {
      return TEST_KANJI.test(str);
    }, "testKanji");
    exports.testNumeric = /* @__PURE__ */ __name(function testNumeric(str) {
      return TEST_NUMERIC.test(str);
    }, "testNumeric");
    exports.testAlphanumeric = /* @__PURE__ */ __name(function testAlphanumeric(str) {
      return TEST_ALPHANUMERIC.test(str);
    }, "testAlphanumeric");
  }
});

// node_modules/qrcode/lib/core/mode.js
var require_mode = __commonJS({
  "node_modules/qrcode/lib/core/mode.js"(exports) {
    var VersionCheck = require_version_check();
    var Regex = require_regex();
    exports.NUMERIC = {
      id: "Numeric",
      bit: 1 << 0,
      ccBits: [10, 12, 14]
    };
    exports.ALPHANUMERIC = {
      id: "Alphanumeric",
      bit: 1 << 1,
      ccBits: [9, 11, 13]
    };
    exports.BYTE = {
      id: "Byte",
      bit: 1 << 2,
      ccBits: [8, 16, 16]
    };
    exports.KANJI = {
      id: "Kanji",
      bit: 1 << 3,
      ccBits: [8, 10, 12]
    };
    exports.MIXED = {
      bit: -1
    };
    exports.getCharCountIndicator = /* @__PURE__ */ __name(function getCharCountIndicator(mode, version) {
      if (!mode.ccBits) throw new Error("Invalid mode: " + mode);
      if (!VersionCheck.isValid(version)) {
        throw new Error("Invalid version: " + version);
      }
      if (version >= 1 && version < 10) return mode.ccBits[0];
      else if (version < 27) return mode.ccBits[1];
      return mode.ccBits[2];
    }, "getCharCountIndicator");
    exports.getBestModeForData = /* @__PURE__ */ __name(function getBestModeForData(dataStr) {
      if (Regex.testNumeric(dataStr)) return exports.NUMERIC;
      else if (Regex.testAlphanumeric(dataStr)) return exports.ALPHANUMERIC;
      else if (Regex.testKanji(dataStr)) return exports.KANJI;
      else return exports.BYTE;
    }, "getBestModeForData");
    exports.toString = /* @__PURE__ */ __name(function toString(mode) {
      if (mode && mode.id) return mode.id;
      throw new Error("Invalid mode");
    }, "toString");
    exports.isValid = /* @__PURE__ */ __name(function isValid(mode) {
      return mode && mode.bit && mode.ccBits;
    }, "isValid");
    function fromString(string3) {
      if (typeof string3 !== "string") {
        throw new Error("Param is not a string");
      }
      const lcStr = string3.toLowerCase();
      switch (lcStr) {
        case "numeric":
          return exports.NUMERIC;
        case "alphanumeric":
          return exports.ALPHANUMERIC;
        case "kanji":
          return exports.KANJI;
        case "byte":
          return exports.BYTE;
        default:
          throw new Error("Unknown mode: " + string3);
      }
    }
    __name(fromString, "fromString");
    exports.from = /* @__PURE__ */ __name(function from(value, defaultValue) {
      if (exports.isValid(value)) {
        return value;
      }
      try {
        return fromString(value);
      } catch (e) {
        return defaultValue;
      }
    }, "from");
  }
});

// node_modules/qrcode/lib/core/version.js
var require_version = __commonJS({
  "node_modules/qrcode/lib/core/version.js"(exports) {
    var Utils = require_utils();
    var ECCode = require_error_correction_code();
    var ECLevel = require_error_correction_level();
    var Mode = require_mode();
    var VersionCheck = require_version_check();
    var G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
    var G18_BCH = Utils.getBCHDigit(G18);
    function getBestVersionForDataLength(mode, length, errorCorrectionLevel) {
      for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
        if (length <= exports.getCapacity(currentVersion, errorCorrectionLevel, mode)) {
          return currentVersion;
        }
      }
      return void 0;
    }
    __name(getBestVersionForDataLength, "getBestVersionForDataLength");
    function getReservedBitsCount(mode, version) {
      return Mode.getCharCountIndicator(mode, version) + 4;
    }
    __name(getReservedBitsCount, "getReservedBitsCount");
    function getTotalBitsFromDataArray(segments, version) {
      let totalBits = 0;
      segments.forEach(function(data) {
        const reservedBits = getReservedBitsCount(data.mode, version);
        totalBits += reservedBits + data.getBitsLength();
      });
      return totalBits;
    }
    __name(getTotalBitsFromDataArray, "getTotalBitsFromDataArray");
    function getBestVersionForMixedData(segments, errorCorrectionLevel) {
      for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
        const length = getTotalBitsFromDataArray(segments, currentVersion);
        if (length <= exports.getCapacity(currentVersion, errorCorrectionLevel, Mode.MIXED)) {
          return currentVersion;
        }
      }
      return void 0;
    }
    __name(getBestVersionForMixedData, "getBestVersionForMixedData");
    exports.from = /* @__PURE__ */ __name(function from(value, defaultValue) {
      if (VersionCheck.isValid(value)) {
        return parseInt(value, 10);
      }
      return defaultValue;
    }, "from");
    exports.getCapacity = /* @__PURE__ */ __name(function getCapacity(version, errorCorrectionLevel, mode) {
      if (!VersionCheck.isValid(version)) {
        throw new Error("Invalid QR Code version");
      }
      if (typeof mode === "undefined") mode = Mode.BYTE;
      const totalCodewords = Utils.getSymbolTotalCodewords(version);
      const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
      const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
      if (mode === Mode.MIXED) return dataTotalCodewordsBits;
      const usableBits = dataTotalCodewordsBits - getReservedBitsCount(mode, version);
      switch (mode) {
        case Mode.NUMERIC:
          return Math.floor(usableBits / 10 * 3);
        case Mode.ALPHANUMERIC:
          return Math.floor(usableBits / 11 * 2);
        case Mode.KANJI:
          return Math.floor(usableBits / 13);
        case Mode.BYTE:
        default:
          return Math.floor(usableBits / 8);
      }
    }, "getCapacity");
    exports.getBestVersionForData = /* @__PURE__ */ __name(function getBestVersionForData(data, errorCorrectionLevel) {
      let seg;
      const ecl = ECLevel.from(errorCorrectionLevel, ECLevel.M);
      if (Array.isArray(data)) {
        if (data.length > 1) {
          return getBestVersionForMixedData(data, ecl);
        }
        if (data.length === 0) {
          return 1;
        }
        seg = data[0];
      } else {
        seg = data;
      }
      return getBestVersionForDataLength(seg.mode, seg.getLength(), ecl);
    }, "getBestVersionForData");
    exports.getEncodedBits = /* @__PURE__ */ __name(function getEncodedBits(version) {
      if (!VersionCheck.isValid(version) || version < 7) {
        throw new Error("Invalid QR Code version");
      }
      let d = version << 12;
      while (Utils.getBCHDigit(d) - G18_BCH >= 0) {
        d ^= G18 << Utils.getBCHDigit(d) - G18_BCH;
      }
      return version << 12 | d;
    }, "getEncodedBits");
  }
});

// node_modules/qrcode/lib/core/format-info.js
var require_format_info = __commonJS({
  "node_modules/qrcode/lib/core/format-info.js"(exports) {
    var Utils = require_utils();
    var G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
    var G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
    var G15_BCH = Utils.getBCHDigit(G15);
    exports.getEncodedBits = /* @__PURE__ */ __name(function getEncodedBits(errorCorrectionLevel, mask) {
      const data = errorCorrectionLevel.bit << 3 | mask;
      let d = data << 10;
      while (Utils.getBCHDigit(d) - G15_BCH >= 0) {
        d ^= G15 << Utils.getBCHDigit(d) - G15_BCH;
      }
      return (data << 10 | d) ^ G15_MASK;
    }, "getEncodedBits");
  }
});

// node_modules/qrcode/lib/core/numeric-data.js
var require_numeric_data = __commonJS({
  "node_modules/qrcode/lib/core/numeric-data.js"(exports, module) {
    var Mode = require_mode();
    function NumericData(data) {
      this.mode = Mode.NUMERIC;
      this.data = data.toString();
    }
    __name(NumericData, "NumericData");
    NumericData.getBitsLength = /* @__PURE__ */ __name(function getBitsLength(length) {
      return 10 * Math.floor(length / 3) + (length % 3 ? length % 3 * 3 + 1 : 0);
    }, "getBitsLength");
    NumericData.prototype.getLength = /* @__PURE__ */ __name(function getLength() {
      return this.data.length;
    }, "getLength");
    NumericData.prototype.getBitsLength = /* @__PURE__ */ __name(function getBitsLength() {
      return NumericData.getBitsLength(this.data.length);
    }, "getBitsLength");
    NumericData.prototype.write = /* @__PURE__ */ __name(function write(bitBuffer) {
      let i, group, value;
      for (i = 0; i + 3 <= this.data.length; i += 3) {
        group = this.data.substr(i, 3);
        value = parseInt(group, 10);
        bitBuffer.put(value, 10);
      }
      const remainingNum = this.data.length - i;
      if (remainingNum > 0) {
        group = this.data.substr(i);
        value = parseInt(group, 10);
        bitBuffer.put(value, remainingNum * 3 + 1);
      }
    }, "write");
    module.exports = NumericData;
  }
});

// node_modules/qrcode/lib/core/alphanumeric-data.js
var require_alphanumeric_data = __commonJS({
  "node_modules/qrcode/lib/core/alphanumeric-data.js"(exports, module) {
    var Mode = require_mode();
    var ALPHA_NUM_CHARS = [
      "0",
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "A",
      "B",
      "C",
      "D",
      "E",
      "F",
      "G",
      "H",
      "I",
      "J",
      "K",
      "L",
      "M",
      "N",
      "O",
      "P",
      "Q",
      "R",
      "S",
      "T",
      "U",
      "V",
      "W",
      "X",
      "Y",
      "Z",
      " ",
      "$",
      "%",
      "*",
      "+",
      "-",
      ".",
      "/",
      ":"
    ];
    function AlphanumericData(data) {
      this.mode = Mode.ALPHANUMERIC;
      this.data = data;
    }
    __name(AlphanumericData, "AlphanumericData");
    AlphanumericData.getBitsLength = /* @__PURE__ */ __name(function getBitsLength(length) {
      return 11 * Math.floor(length / 2) + 6 * (length % 2);
    }, "getBitsLength");
    AlphanumericData.prototype.getLength = /* @__PURE__ */ __name(function getLength() {
      return this.data.length;
    }, "getLength");
    AlphanumericData.prototype.getBitsLength = /* @__PURE__ */ __name(function getBitsLength() {
      return AlphanumericData.getBitsLength(this.data.length);
    }, "getBitsLength");
    AlphanumericData.prototype.write = /* @__PURE__ */ __name(function write(bitBuffer) {
      let i;
      for (i = 0; i + 2 <= this.data.length; i += 2) {
        let value = ALPHA_NUM_CHARS.indexOf(this.data[i]) * 45;
        value += ALPHA_NUM_CHARS.indexOf(this.data[i + 1]);
        bitBuffer.put(value, 11);
      }
      if (this.data.length % 2) {
        bitBuffer.put(ALPHA_NUM_CHARS.indexOf(this.data[i]), 6);
      }
    }, "write");
    module.exports = AlphanumericData;
  }
});

// node_modules/qrcode/lib/core/byte-data.js
var require_byte_data = __commonJS({
  "node_modules/qrcode/lib/core/byte-data.js"(exports, module) {
    var Mode = require_mode();
    function ByteData(data) {
      this.mode = Mode.BYTE;
      if (typeof data === "string") {
        this.data = new TextEncoder().encode(data);
      } else {
        this.data = new Uint8Array(data);
      }
    }
    __name(ByteData, "ByteData");
    ByteData.getBitsLength = /* @__PURE__ */ __name(function getBitsLength(length) {
      return length * 8;
    }, "getBitsLength");
    ByteData.prototype.getLength = /* @__PURE__ */ __name(function getLength() {
      return this.data.length;
    }, "getLength");
    ByteData.prototype.getBitsLength = /* @__PURE__ */ __name(function getBitsLength() {
      return ByteData.getBitsLength(this.data.length);
    }, "getBitsLength");
    ByteData.prototype.write = function(bitBuffer) {
      for (let i = 0, l = this.data.length; i < l; i++) {
        bitBuffer.put(this.data[i], 8);
      }
    };
    module.exports = ByteData;
  }
});

// node_modules/qrcode/lib/core/kanji-data.js
var require_kanji_data = __commonJS({
  "node_modules/qrcode/lib/core/kanji-data.js"(exports, module) {
    var Mode = require_mode();
    var Utils = require_utils();
    function KanjiData(data) {
      this.mode = Mode.KANJI;
      this.data = data;
    }
    __name(KanjiData, "KanjiData");
    KanjiData.getBitsLength = /* @__PURE__ */ __name(function getBitsLength(length) {
      return length * 13;
    }, "getBitsLength");
    KanjiData.prototype.getLength = /* @__PURE__ */ __name(function getLength() {
      return this.data.length;
    }, "getLength");
    KanjiData.prototype.getBitsLength = /* @__PURE__ */ __name(function getBitsLength() {
      return KanjiData.getBitsLength(this.data.length);
    }, "getBitsLength");
    KanjiData.prototype.write = function(bitBuffer) {
      let i;
      for (i = 0; i < this.data.length; i++) {
        let value = Utils.toSJIS(this.data[i]);
        if (value >= 33088 && value <= 40956) {
          value -= 33088;
        } else if (value >= 57408 && value <= 60351) {
          value -= 49472;
        } else {
          throw new Error(
            "Invalid SJIS character: " + this.data[i] + "\nMake sure your charset is UTF-8"
          );
        }
        value = (value >>> 8 & 255) * 192 + (value & 255);
        bitBuffer.put(value, 13);
      }
    };
    module.exports = KanjiData;
  }
});

// node_modules/dijkstrajs/dijkstra.js
var require_dijkstra = __commonJS({
  "node_modules/dijkstrajs/dijkstra.js"(exports, module) {
    "use strict";
    var dijkstra = {
      single_source_shortest_paths: /* @__PURE__ */ __name(function(graph, s, d) {
        var predecessors = {};
        var costs = {};
        costs[s] = 0;
        var open = dijkstra.PriorityQueue.make();
        open.push(s, 0);
        var closest, u, v, cost_of_s_to_u, adjacent_nodes, cost_of_e, cost_of_s_to_u_plus_cost_of_e, cost_of_s_to_v, first_visit;
        while (!open.empty()) {
          closest = open.pop();
          u = closest.value;
          cost_of_s_to_u = closest.cost;
          adjacent_nodes = graph[u] || {};
          for (v in adjacent_nodes) {
            if (adjacent_nodes.hasOwnProperty(v)) {
              cost_of_e = adjacent_nodes[v];
              cost_of_s_to_u_plus_cost_of_e = cost_of_s_to_u + cost_of_e;
              cost_of_s_to_v = costs[v];
              first_visit = typeof costs[v] === "undefined";
              if (first_visit || cost_of_s_to_v > cost_of_s_to_u_plus_cost_of_e) {
                costs[v] = cost_of_s_to_u_plus_cost_of_e;
                open.push(v, cost_of_s_to_u_plus_cost_of_e);
                predecessors[v] = u;
              }
            }
          }
        }
        if (typeof d !== "undefined" && typeof costs[d] === "undefined") {
          var msg = ["Could not find a path from ", s, " to ", d, "."].join("");
          throw new Error(msg);
        }
        return predecessors;
      }, "single_source_shortest_paths"),
      extract_shortest_path_from_predecessor_list: /* @__PURE__ */ __name(function(predecessors, d) {
        var nodes = [];
        var u = d;
        var predecessor;
        while (u) {
          nodes.push(u);
          predecessor = predecessors[u];
          u = predecessors[u];
        }
        nodes.reverse();
        return nodes;
      }, "extract_shortest_path_from_predecessor_list"),
      find_path: /* @__PURE__ */ __name(function(graph, s, d) {
        var predecessors = dijkstra.single_source_shortest_paths(graph, s, d);
        return dijkstra.extract_shortest_path_from_predecessor_list(
          predecessors,
          d
        );
      }, "find_path"),
      /**
       * A very naive priority queue implementation.
       */
      PriorityQueue: {
        make: /* @__PURE__ */ __name(function(opts) {
          var T = dijkstra.PriorityQueue, t = {}, key;
          opts = opts || {};
          for (key in T) {
            if (T.hasOwnProperty(key)) {
              t[key] = T[key];
            }
          }
          t.queue = [];
          t.sorter = opts.sorter || T.default_sorter;
          return t;
        }, "make"),
        default_sorter: /* @__PURE__ */ __name(function(a, b) {
          return a.cost - b.cost;
        }, "default_sorter"),
        /**
         * Add a new item to the queue and ensure the highest priority element
         * is at the front of the queue.
         */
        push: /* @__PURE__ */ __name(function(value, cost) {
          var item = { value, cost };
          this.queue.push(item);
          this.queue.sort(this.sorter);
        }, "push"),
        /**
         * Return the highest priority element in the queue.
         */
        pop: /* @__PURE__ */ __name(function() {
          return this.queue.shift();
        }, "pop"),
        empty: /* @__PURE__ */ __name(function() {
          return this.queue.length === 0;
        }, "empty")
      }
    };
    if (typeof module !== "undefined") {
      module.exports = dijkstra;
    }
  }
});

// node_modules/qrcode/lib/core/segments.js
var require_segments = __commonJS({
  "node_modules/qrcode/lib/core/segments.js"(exports) {
    var Mode = require_mode();
    var NumericData = require_numeric_data();
    var AlphanumericData = require_alphanumeric_data();
    var ByteData = require_byte_data();
    var KanjiData = require_kanji_data();
    var Regex = require_regex();
    var Utils = require_utils();
    var dijkstra = require_dijkstra();
    function getStringByteLength(str) {
      return unescape(encodeURIComponent(str)).length;
    }
    __name(getStringByteLength, "getStringByteLength");
    function getSegments(regex, mode, str) {
      const segments = [];
      let result;
      while ((result = regex.exec(str)) !== null) {
        segments.push({
          data: result[0],
          index: result.index,
          mode,
          length: result[0].length
        });
      }
      return segments;
    }
    __name(getSegments, "getSegments");
    function getSegmentsFromString(dataStr) {
      const numSegs = getSegments(Regex.NUMERIC, Mode.NUMERIC, dataStr);
      const alphaNumSegs = getSegments(Regex.ALPHANUMERIC, Mode.ALPHANUMERIC, dataStr);
      let byteSegs;
      let kanjiSegs;
      if (Utils.isKanjiModeEnabled()) {
        byteSegs = getSegments(Regex.BYTE, Mode.BYTE, dataStr);
        kanjiSegs = getSegments(Regex.KANJI, Mode.KANJI, dataStr);
      } else {
        byteSegs = getSegments(Regex.BYTE_KANJI, Mode.BYTE, dataStr);
        kanjiSegs = [];
      }
      const segs = numSegs.concat(alphaNumSegs, byteSegs, kanjiSegs);
      return segs.sort(function(s1, s2) {
        return s1.index - s2.index;
      }).map(function(obj) {
        return {
          data: obj.data,
          mode: obj.mode,
          length: obj.length
        };
      });
    }
    __name(getSegmentsFromString, "getSegmentsFromString");
    function getSegmentBitsLength(length, mode) {
      switch (mode) {
        case Mode.NUMERIC:
          return NumericData.getBitsLength(length);
        case Mode.ALPHANUMERIC:
          return AlphanumericData.getBitsLength(length);
        case Mode.KANJI:
          return KanjiData.getBitsLength(length);
        case Mode.BYTE:
          return ByteData.getBitsLength(length);
      }
    }
    __name(getSegmentBitsLength, "getSegmentBitsLength");
    function mergeSegments(segs) {
      return segs.reduce(function(acc, curr) {
        const prevSeg = acc.length - 1 >= 0 ? acc[acc.length - 1] : null;
        if (prevSeg && prevSeg.mode === curr.mode) {
          acc[acc.length - 1].data += curr.data;
          return acc;
        }
        acc.push(curr);
        return acc;
      }, []);
    }
    __name(mergeSegments, "mergeSegments");
    function buildNodes(segs) {
      const nodes = [];
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        switch (seg.mode) {
          case Mode.NUMERIC:
            nodes.push([
              seg,
              { data: seg.data, mode: Mode.ALPHANUMERIC, length: seg.length },
              { data: seg.data, mode: Mode.BYTE, length: seg.length }
            ]);
            break;
          case Mode.ALPHANUMERIC:
            nodes.push([
              seg,
              { data: seg.data, mode: Mode.BYTE, length: seg.length }
            ]);
            break;
          case Mode.KANJI:
            nodes.push([
              seg,
              { data: seg.data, mode: Mode.BYTE, length: getStringByteLength(seg.data) }
            ]);
            break;
          case Mode.BYTE:
            nodes.push([
              { data: seg.data, mode: Mode.BYTE, length: getStringByteLength(seg.data) }
            ]);
        }
      }
      return nodes;
    }
    __name(buildNodes, "buildNodes");
    function buildGraph(nodes, version) {
      const table = {};
      const graph = { start: {} };
      let prevNodeIds = ["start"];
      for (let i = 0; i < nodes.length; i++) {
        const nodeGroup = nodes[i];
        const currentNodeIds = [];
        for (let j = 0; j < nodeGroup.length; j++) {
          const node = nodeGroup[j];
          const key = "" + i + j;
          currentNodeIds.push(key);
          table[key] = { node, lastCount: 0 };
          graph[key] = {};
          for (let n = 0; n < prevNodeIds.length; n++) {
            const prevNodeId = prevNodeIds[n];
            if (table[prevNodeId] && table[prevNodeId].node.mode === node.mode) {
              graph[prevNodeId][key] = getSegmentBitsLength(table[prevNodeId].lastCount + node.length, node.mode) - getSegmentBitsLength(table[prevNodeId].lastCount, node.mode);
              table[prevNodeId].lastCount += node.length;
            } else {
              if (table[prevNodeId]) table[prevNodeId].lastCount = node.length;
              graph[prevNodeId][key] = getSegmentBitsLength(node.length, node.mode) + 4 + Mode.getCharCountIndicator(node.mode, version);
            }
          }
        }
        prevNodeIds = currentNodeIds;
      }
      for (let n = 0; n < prevNodeIds.length; n++) {
        graph[prevNodeIds[n]].end = 0;
      }
      return { map: graph, table };
    }
    __name(buildGraph, "buildGraph");
    function buildSingleSegment(data, modesHint) {
      let mode;
      const bestMode = Mode.getBestModeForData(data);
      mode = Mode.from(modesHint, bestMode);
      if (mode !== Mode.BYTE && mode.bit < bestMode.bit) {
        throw new Error('"' + data + '" cannot be encoded with mode ' + Mode.toString(mode) + ".\n Suggested mode is: " + Mode.toString(bestMode));
      }
      if (mode === Mode.KANJI && !Utils.isKanjiModeEnabled()) {
        mode = Mode.BYTE;
      }
      switch (mode) {
        case Mode.NUMERIC:
          return new NumericData(data);
        case Mode.ALPHANUMERIC:
          return new AlphanumericData(data);
        case Mode.KANJI:
          return new KanjiData(data);
        case Mode.BYTE:
          return new ByteData(data);
      }
    }
    __name(buildSingleSegment, "buildSingleSegment");
    exports.fromArray = /* @__PURE__ */ __name(function fromArray(array) {
      return array.reduce(function(acc, seg) {
        if (typeof seg === "string") {
          acc.push(buildSingleSegment(seg, null));
        } else if (seg.data) {
          acc.push(buildSingleSegment(seg.data, seg.mode));
        }
        return acc;
      }, []);
    }, "fromArray");
    exports.fromString = /* @__PURE__ */ __name(function fromString(data, version) {
      const segs = getSegmentsFromString(data, Utils.isKanjiModeEnabled());
      const nodes = buildNodes(segs);
      const graph = buildGraph(nodes, version);
      const path = dijkstra.find_path(graph.map, "start", "end");
      const optimizedSegs = [];
      for (let i = 1; i < path.length - 1; i++) {
        optimizedSegs.push(graph.table[path[i]].node);
      }
      return exports.fromArray(mergeSegments(optimizedSegs));
    }, "fromString");
    exports.rawSplit = /* @__PURE__ */ __name(function rawSplit(data) {
      return exports.fromArray(
        getSegmentsFromString(data, Utils.isKanjiModeEnabled())
      );
    }, "rawSplit");
  }
});

// node_modules/qrcode/lib/core/qrcode.js
var require_qrcode = __commonJS({
  "node_modules/qrcode/lib/core/qrcode.js"(exports) {
    var Utils = require_utils();
    var ECLevel = require_error_correction_level();
    var BitBuffer = require_bit_buffer();
    var BitMatrix = require_bit_matrix();
    var AlignmentPattern = require_alignment_pattern();
    var FinderPattern = require_finder_pattern();
    var MaskPattern = require_mask_pattern();
    var ECCode = require_error_correction_code();
    var ReedSolomonEncoder = require_reed_solomon_encoder();
    var Version = require_version();
    var FormatInfo = require_format_info();
    var Mode = require_mode();
    var Segments = require_segments();
    function setupFinderPattern(matrix, version) {
      const size = matrix.size;
      const pos = FinderPattern.getPositions(version);
      for (let i = 0; i < pos.length; i++) {
        const row = pos[i][0];
        const col = pos[i][1];
        for (let r = -1; r <= 7; r++) {
          if (row + r <= -1 || size <= row + r) continue;
          for (let c = -1; c <= 7; c++) {
            if (col + c <= -1 || size <= col + c) continue;
            if (r >= 0 && r <= 6 && (c === 0 || c === 6) || c >= 0 && c <= 6 && (r === 0 || r === 6) || r >= 2 && r <= 4 && c >= 2 && c <= 4) {
              matrix.set(row + r, col + c, true, true);
            } else {
              matrix.set(row + r, col + c, false, true);
            }
          }
        }
      }
    }
    __name(setupFinderPattern, "setupFinderPattern");
    function setupTimingPattern(matrix) {
      const size = matrix.size;
      for (let r = 8; r < size - 8; r++) {
        const value = r % 2 === 0;
        matrix.set(r, 6, value, true);
        matrix.set(6, r, value, true);
      }
    }
    __name(setupTimingPattern, "setupTimingPattern");
    function setupAlignmentPattern(matrix, version) {
      const pos = AlignmentPattern.getPositions(version);
      for (let i = 0; i < pos.length; i++) {
        const row = pos[i][0];
        const col = pos[i][1];
        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            if (r === -2 || r === 2 || c === -2 || c === 2 || r === 0 && c === 0) {
              matrix.set(row + r, col + c, true, true);
            } else {
              matrix.set(row + r, col + c, false, true);
            }
          }
        }
      }
    }
    __name(setupAlignmentPattern, "setupAlignmentPattern");
    function setupVersionInfo(matrix, version) {
      const size = matrix.size;
      const bits = Version.getEncodedBits(version);
      let row, col, mod;
      for (let i = 0; i < 18; i++) {
        row = Math.floor(i / 3);
        col = i % 3 + size - 8 - 3;
        mod = (bits >> i & 1) === 1;
        matrix.set(row, col, mod, true);
        matrix.set(col, row, mod, true);
      }
    }
    __name(setupVersionInfo, "setupVersionInfo");
    function setupFormatInfo(matrix, errorCorrectionLevel, maskPattern) {
      const size = matrix.size;
      const bits = FormatInfo.getEncodedBits(errorCorrectionLevel, maskPattern);
      let i, mod;
      for (i = 0; i < 15; i++) {
        mod = (bits >> i & 1) === 1;
        if (i < 6) {
          matrix.set(i, 8, mod, true);
        } else if (i < 8) {
          matrix.set(i + 1, 8, mod, true);
        } else {
          matrix.set(size - 15 + i, 8, mod, true);
        }
        if (i < 8) {
          matrix.set(8, size - i - 1, mod, true);
        } else if (i < 9) {
          matrix.set(8, 15 - i - 1 + 1, mod, true);
        } else {
          matrix.set(8, 15 - i - 1, mod, true);
        }
      }
      matrix.set(size - 8, 8, 1, true);
    }
    __name(setupFormatInfo, "setupFormatInfo");
    function setupData(matrix, data) {
      const size = matrix.size;
      let inc = -1;
      let row = size - 1;
      let bitIndex = 7;
      let byteIndex = 0;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        while (true) {
          for (let c = 0; c < 2; c++) {
            if (!matrix.isReserved(row, col - c)) {
              let dark = false;
              if (byteIndex < data.length) {
                dark = (data[byteIndex] >>> bitIndex & 1) === 1;
              }
              matrix.set(row, col - c, dark);
              bitIndex--;
              if (bitIndex === -1) {
                byteIndex++;
                bitIndex = 7;
              }
            }
          }
          row += inc;
          if (row < 0 || size <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    }
    __name(setupData, "setupData");
    function createData(version, errorCorrectionLevel, segments) {
      const buffer = new BitBuffer();
      segments.forEach(function(data) {
        buffer.put(data.mode.bit, 4);
        buffer.put(data.getLength(), Mode.getCharCountIndicator(data.mode, version));
        data.write(buffer);
      });
      const totalCodewords = Utils.getSymbolTotalCodewords(version);
      const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
      const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
      if (buffer.getLengthInBits() + 4 <= dataTotalCodewordsBits) {
        buffer.put(0, 4);
      }
      while (buffer.getLengthInBits() % 8 !== 0) {
        buffer.putBit(0);
      }
      const remainingByte = (dataTotalCodewordsBits - buffer.getLengthInBits()) / 8;
      for (let i = 0; i < remainingByte; i++) {
        buffer.put(i % 2 ? 17 : 236, 8);
      }
      return createCodewords(buffer, version, errorCorrectionLevel);
    }
    __name(createData, "createData");
    function createCodewords(bitBuffer, version, errorCorrectionLevel) {
      const totalCodewords = Utils.getSymbolTotalCodewords(version);
      const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
      const dataTotalCodewords = totalCodewords - ecTotalCodewords;
      const ecTotalBlocks = ECCode.getBlocksCount(version, errorCorrectionLevel);
      const blocksInGroup2 = totalCodewords % ecTotalBlocks;
      const blocksInGroup1 = ecTotalBlocks - blocksInGroup2;
      const totalCodewordsInGroup1 = Math.floor(totalCodewords / ecTotalBlocks);
      const dataCodewordsInGroup1 = Math.floor(dataTotalCodewords / ecTotalBlocks);
      const dataCodewordsInGroup2 = dataCodewordsInGroup1 + 1;
      const ecCount = totalCodewordsInGroup1 - dataCodewordsInGroup1;
      const rs = new ReedSolomonEncoder(ecCount);
      let offset = 0;
      const dcData = new Array(ecTotalBlocks);
      const ecData = new Array(ecTotalBlocks);
      let maxDataSize = 0;
      const buffer = new Uint8Array(bitBuffer.buffer);
      for (let b = 0; b < ecTotalBlocks; b++) {
        const dataSize = b < blocksInGroup1 ? dataCodewordsInGroup1 : dataCodewordsInGroup2;
        dcData[b] = buffer.slice(offset, offset + dataSize);
        ecData[b] = rs.encode(dcData[b]);
        offset += dataSize;
        maxDataSize = Math.max(maxDataSize, dataSize);
      }
      const data = new Uint8Array(totalCodewords);
      let index = 0;
      let i, r;
      for (i = 0; i < maxDataSize; i++) {
        for (r = 0; r < ecTotalBlocks; r++) {
          if (i < dcData[r].length) {
            data[index++] = dcData[r][i];
          }
        }
      }
      for (i = 0; i < ecCount; i++) {
        for (r = 0; r < ecTotalBlocks; r++) {
          data[index++] = ecData[r][i];
        }
      }
      return data;
    }
    __name(createCodewords, "createCodewords");
    function createSymbol(data, version, errorCorrectionLevel, maskPattern) {
      let segments;
      if (Array.isArray(data)) {
        segments = Segments.fromArray(data);
      } else if (typeof data === "string") {
        let estimatedVersion = version;
        if (!estimatedVersion) {
          const rawSegments = Segments.rawSplit(data);
          estimatedVersion = Version.getBestVersionForData(rawSegments, errorCorrectionLevel);
        }
        segments = Segments.fromString(data, estimatedVersion || 40);
      } else {
        throw new Error("Invalid data");
      }
      const bestVersion = Version.getBestVersionForData(segments, errorCorrectionLevel);
      if (!bestVersion) {
        throw new Error("The amount of data is too big to be stored in a QR Code");
      }
      if (!version) {
        version = bestVersion;
      } else if (version < bestVersion) {
        throw new Error(
          "\nThe chosen QR Code version cannot contain this amount of data.\nMinimum version required to store current data is: " + bestVersion + ".\n"
        );
      }
      const dataBits = createData(version, errorCorrectionLevel, segments);
      const moduleCount = Utils.getSymbolSize(version);
      const modules = new BitMatrix(moduleCount);
      setupFinderPattern(modules, version);
      setupTimingPattern(modules);
      setupAlignmentPattern(modules, version);
      setupFormatInfo(modules, errorCorrectionLevel, 0);
      if (version >= 7) {
        setupVersionInfo(modules, version);
      }
      setupData(modules, dataBits);
      if (isNaN(maskPattern)) {
        maskPattern = MaskPattern.getBestMask(
          modules,
          setupFormatInfo.bind(null, modules, errorCorrectionLevel)
        );
      }
      MaskPattern.applyMask(maskPattern, modules);
      setupFormatInfo(modules, errorCorrectionLevel, maskPattern);
      return {
        modules,
        version,
        errorCorrectionLevel,
        maskPattern,
        segments
      };
    }
    __name(createSymbol, "createSymbol");
    exports.create = /* @__PURE__ */ __name(function create(data, options) {
      if (typeof data === "undefined" || data === "") {
        throw new Error("No input text");
      }
      let errorCorrectionLevel = ECLevel.M;
      let version;
      let mask;
      if (typeof options !== "undefined") {
        errorCorrectionLevel = ECLevel.from(options.errorCorrectionLevel, ECLevel.M);
        version = Version.from(options.version);
        mask = MaskPattern.from(options.maskPattern);
        if (options.toSJISFunc) {
          Utils.setToSJISFunction(options.toSJISFunc);
        }
      }
      return createSymbol(data, version, errorCorrectionLevel, mask);
    }, "create");
  }
});

// node-built-in-modules:fs
import libDefault from "fs";
var require_fs = __commonJS({
  "node-built-in-modules:fs"(exports, module) {
    module.exports = libDefault;
  }
});

// node-built-in-modules:util
import libDefault2 from "util";
var require_util = __commonJS({
  "node-built-in-modules:util"(exports, module) {
    module.exports = libDefault2;
  }
});

// node-built-in-modules:stream
import libDefault3 from "stream";
var require_stream = __commonJS({
  "node-built-in-modules:stream"(exports, module) {
    module.exports = libDefault3;
  }
});

// node-built-in-modules:zlib
import libDefault4 from "zlib";
var require_zlib = __commonJS({
  "node-built-in-modules:zlib"(exports, module) {
    module.exports = libDefault4;
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/chunkstream.js
var require_chunkstream = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/chunkstream.js"(exports, module) {
    "use strict";
    var util = require_util();
    var Stream = require_stream();
    var ChunkStream = module.exports = function() {
      Stream.call(this);
      this._buffers = [];
      this._buffered = 0;
      this._reads = [];
      this._paused = false;
      this._encoding = "utf8";
      this.writable = true;
    };
    util.inherits(ChunkStream, Stream);
    ChunkStream.prototype.read = function(length, callback) {
      this._reads.push({
        length: Math.abs(length),
        // if length < 0 then at most this length
        allowLess: length < 0,
        func: callback
      });
      process.nextTick(
        function() {
          this._process();
          if (this._paused && this._reads && this._reads.length > 0) {
            this._paused = false;
            this.emit("drain");
          }
        }.bind(this)
      );
    };
    ChunkStream.prototype.write = function(data, encoding) {
      if (!this.writable) {
        this.emit("error", new Error("Stream not writable"));
        return false;
      }
      let dataBuffer;
      if (Buffer.isBuffer(data)) {
        dataBuffer = data;
      } else {
        dataBuffer = Buffer.from(data, encoding || this._encoding);
      }
      this._buffers.push(dataBuffer);
      this._buffered += dataBuffer.length;
      this._process();
      if (this._reads && this._reads.length === 0) {
        this._paused = true;
      }
      return this.writable && !this._paused;
    };
    ChunkStream.prototype.end = function(data, encoding) {
      if (data) {
        this.write(data, encoding);
      }
      this.writable = false;
      if (!this._buffers) {
        return;
      }
      if (this._buffers.length === 0) {
        this._end();
      } else {
        this._buffers.push(null);
        this._process();
      }
    };
    ChunkStream.prototype.destroySoon = ChunkStream.prototype.end;
    ChunkStream.prototype._end = function() {
      if (this._reads.length > 0) {
        this.emit("error", new Error("Unexpected end of input"));
      }
      this.destroy();
    };
    ChunkStream.prototype.destroy = function() {
      if (!this._buffers) {
        return;
      }
      this.writable = false;
      this._reads = null;
      this._buffers = null;
      this.emit("close");
    };
    ChunkStream.prototype._processReadAllowingLess = function(read) {
      this._reads.shift();
      let smallerBuf = this._buffers[0];
      if (smallerBuf.length > read.length) {
        this._buffered -= read.length;
        this._buffers[0] = smallerBuf.slice(read.length);
        read.func.call(this, smallerBuf.slice(0, read.length));
      } else {
        this._buffered -= smallerBuf.length;
        this._buffers.shift();
        read.func.call(this, smallerBuf);
      }
    };
    ChunkStream.prototype._processRead = function(read) {
      this._reads.shift();
      let pos = 0;
      let count = 0;
      let data = Buffer.alloc(read.length);
      while (pos < read.length) {
        let buf = this._buffers[count++];
        let len = Math.min(buf.length, read.length - pos);
        buf.copy(data, pos, 0, len);
        pos += len;
        if (len !== buf.length) {
          this._buffers[--count] = buf.slice(len);
        }
      }
      if (count > 0) {
        this._buffers.splice(0, count);
      }
      this._buffered -= read.length;
      read.func.call(this, data);
    };
    ChunkStream.prototype._process = function() {
      try {
        while (this._buffered > 0 && this._reads && this._reads.length > 0) {
          let read = this._reads[0];
          if (read.allowLess) {
            this._processReadAllowingLess(read);
          } else if (this._buffered >= read.length) {
            this._processRead(read);
          } else {
            break;
          }
        }
        if (this._buffers && !this.writable) {
          this._end();
        }
      } catch (ex) {
        this.emit("error", ex);
      }
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/interlace.js
var require_interlace = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/interlace.js"(exports) {
    "use strict";
    var imagePasses = [
      {
        // pass 1 - 1px
        x: [0],
        y: [0]
      },
      {
        // pass 2 - 1px
        x: [4],
        y: [0]
      },
      {
        // pass 3 - 2px
        x: [0, 4],
        y: [4]
      },
      {
        // pass 4 - 4px
        x: [2, 6],
        y: [0, 4]
      },
      {
        // pass 5 - 8px
        x: [0, 2, 4, 6],
        y: [2, 6]
      },
      {
        // pass 6 - 16px
        x: [1, 3, 5, 7],
        y: [0, 2, 4, 6]
      },
      {
        // pass 7 - 32px
        x: [0, 1, 2, 3, 4, 5, 6, 7],
        y: [1, 3, 5, 7]
      }
    ];
    exports.getImagePasses = function(width, height) {
      let images = [];
      let xLeftOver = width % 8;
      let yLeftOver = height % 8;
      let xRepeats = (width - xLeftOver) / 8;
      let yRepeats = (height - yLeftOver) / 8;
      for (let i = 0; i < imagePasses.length; i++) {
        let pass = imagePasses[i];
        let passWidth = xRepeats * pass.x.length;
        let passHeight = yRepeats * pass.y.length;
        for (let j = 0; j < pass.x.length; j++) {
          if (pass.x[j] < xLeftOver) {
            passWidth++;
          } else {
            break;
          }
        }
        for (let j = 0; j < pass.y.length; j++) {
          if (pass.y[j] < yLeftOver) {
            passHeight++;
          } else {
            break;
          }
        }
        if (passWidth > 0 && passHeight > 0) {
          images.push({ width: passWidth, height: passHeight, index: i });
        }
      }
      return images;
    };
    exports.getInterlaceIterator = function(width) {
      return function(x, y, pass) {
        let outerXLeftOver = x % imagePasses[pass].x.length;
        let outerX = (x - outerXLeftOver) / imagePasses[pass].x.length * 8 + imagePasses[pass].x[outerXLeftOver];
        let outerYLeftOver = y % imagePasses[pass].y.length;
        let outerY = (y - outerYLeftOver) / imagePasses[pass].y.length * 8 + imagePasses[pass].y[outerYLeftOver];
        return outerX * 4 + outerY * width * 4;
      };
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/paeth-predictor.js
var require_paeth_predictor = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/paeth-predictor.js"(exports, module) {
    "use strict";
    module.exports = /* @__PURE__ */ __name(function paethPredictor(left, above, upLeft) {
      let paeth = left + above - upLeft;
      let pLeft = Math.abs(paeth - left);
      let pAbove = Math.abs(paeth - above);
      let pUpLeft = Math.abs(paeth - upLeft);
      if (pLeft <= pAbove && pLeft <= pUpLeft) {
        return left;
      }
      if (pAbove <= pUpLeft) {
        return above;
      }
      return upLeft;
    }, "paethPredictor");
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/filter-parse.js
var require_filter_parse = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/filter-parse.js"(exports, module) {
    "use strict";
    var interlaceUtils = require_interlace();
    var paethPredictor = require_paeth_predictor();
    function getByteWidth(width, bpp, depth) {
      let byteWidth = width * bpp;
      if (depth !== 8) {
        byteWidth = Math.ceil(byteWidth / (8 / depth));
      }
      return byteWidth;
    }
    __name(getByteWidth, "getByteWidth");
    var Filter = module.exports = function(bitmapInfo, dependencies) {
      let width = bitmapInfo.width;
      let height = bitmapInfo.height;
      let interlace = bitmapInfo.interlace;
      let bpp = bitmapInfo.bpp;
      let depth = bitmapInfo.depth;
      this.read = dependencies.read;
      this.write = dependencies.write;
      this.complete = dependencies.complete;
      this._imageIndex = 0;
      this._images = [];
      if (interlace) {
        let passes = interlaceUtils.getImagePasses(width, height);
        for (let i = 0; i < passes.length; i++) {
          this._images.push({
            byteWidth: getByteWidth(passes[i].width, bpp, depth),
            height: passes[i].height,
            lineIndex: 0
          });
        }
      } else {
        this._images.push({
          byteWidth: getByteWidth(width, bpp, depth),
          height,
          lineIndex: 0
        });
      }
      if (depth === 8) {
        this._xComparison = bpp;
      } else if (depth === 16) {
        this._xComparison = bpp * 2;
      } else {
        this._xComparison = 1;
      }
    };
    Filter.prototype.start = function() {
      this.read(
        this._images[this._imageIndex].byteWidth + 1,
        this._reverseFilterLine.bind(this)
      );
    };
    Filter.prototype._unFilterType1 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f1Left = x > xBiggerThan ? unfilteredLine[x - xComparison] : 0;
        unfilteredLine[x] = rawByte + f1Left;
      }
    };
    Filter.prototype._unFilterType2 = function(rawData, unfilteredLine, byteWidth) {
      let lastLine = this._lastLine;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f2Up = lastLine ? lastLine[x] : 0;
        unfilteredLine[x] = rawByte + f2Up;
      }
    };
    Filter.prototype._unFilterType3 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      let lastLine = this._lastLine;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f3Up = lastLine ? lastLine[x] : 0;
        let f3Left = x > xBiggerThan ? unfilteredLine[x - xComparison] : 0;
        let f3Add = Math.floor((f3Left + f3Up) / 2);
        unfilteredLine[x] = rawByte + f3Add;
      }
    };
    Filter.prototype._unFilterType4 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      let lastLine = this._lastLine;
      for (let x = 0; x < byteWidth; x++) {
        let rawByte = rawData[1 + x];
        let f4Up = lastLine ? lastLine[x] : 0;
        let f4Left = x > xBiggerThan ? unfilteredLine[x - xComparison] : 0;
        let f4UpLeft = x > xBiggerThan && lastLine ? lastLine[x - xComparison] : 0;
        let f4Add = paethPredictor(f4Left, f4Up, f4UpLeft);
        unfilteredLine[x] = rawByte + f4Add;
      }
    };
    Filter.prototype._reverseFilterLine = function(rawData) {
      let filter = rawData[0];
      let unfilteredLine;
      let currentImage = this._images[this._imageIndex];
      let byteWidth = currentImage.byteWidth;
      if (filter === 0) {
        unfilteredLine = rawData.slice(1, byteWidth + 1);
      } else {
        unfilteredLine = Buffer.alloc(byteWidth);
        switch (filter) {
          case 1:
            this._unFilterType1(rawData, unfilteredLine, byteWidth);
            break;
          case 2:
            this._unFilterType2(rawData, unfilteredLine, byteWidth);
            break;
          case 3:
            this._unFilterType3(rawData, unfilteredLine, byteWidth);
            break;
          case 4:
            this._unFilterType4(rawData, unfilteredLine, byteWidth);
            break;
          default:
            throw new Error("Unrecognised filter type - " + filter);
        }
      }
      this.write(unfilteredLine);
      currentImage.lineIndex++;
      if (currentImage.lineIndex >= currentImage.height) {
        this._lastLine = null;
        this._imageIndex++;
        currentImage = this._images[this._imageIndex];
      } else {
        this._lastLine = unfilteredLine;
      }
      if (currentImage) {
        this.read(currentImage.byteWidth + 1, this._reverseFilterLine.bind(this));
      } else {
        this._lastLine = null;
        this.complete();
      }
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/filter-parse-async.js
var require_filter_parse_async = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/filter-parse-async.js"(exports, module) {
    "use strict";
    var util = require_util();
    var ChunkStream = require_chunkstream();
    var Filter = require_filter_parse();
    var FilterAsync = module.exports = function(bitmapInfo) {
      ChunkStream.call(this);
      let buffers = [];
      let that = this;
      this._filter = new Filter(bitmapInfo, {
        read: this.read.bind(this),
        write: /* @__PURE__ */ __name(function(buffer) {
          buffers.push(buffer);
        }, "write"),
        complete: /* @__PURE__ */ __name(function() {
          that.emit("complete", Buffer.concat(buffers));
        }, "complete")
      });
      this._filter.start();
    };
    util.inherits(FilterAsync, ChunkStream);
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/constants.js
var require_constants = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/constants.js"(exports, module) {
    "use strict";
    module.exports = {
      PNG_SIGNATURE: [137, 80, 78, 71, 13, 10, 26, 10],
      TYPE_IHDR: 1229472850,
      TYPE_IEND: 1229278788,
      TYPE_IDAT: 1229209940,
      TYPE_PLTE: 1347179589,
      TYPE_tRNS: 1951551059,
      // eslint-disable-line camelcase
      TYPE_gAMA: 1732332865,
      // eslint-disable-line camelcase
      // color-type bits
      COLORTYPE_GRAYSCALE: 0,
      COLORTYPE_PALETTE: 1,
      COLORTYPE_COLOR: 2,
      COLORTYPE_ALPHA: 4,
      // e.g. grayscale and alpha
      // color-type combinations
      COLORTYPE_PALETTE_COLOR: 3,
      COLORTYPE_COLOR_ALPHA: 6,
      COLORTYPE_TO_BPP_MAP: {
        0: 1,
        2: 3,
        3: 1,
        4: 2,
        6: 4
      },
      GAMMA_DIVISION: 1e5
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/crc.js
var require_crc = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/crc.js"(exports, module) {
    "use strict";
    var crcTable = [];
    (function() {
      for (let i = 0; i < 256; i++) {
        let currentCrc = i;
        for (let j = 0; j < 8; j++) {
          if (currentCrc & 1) {
            currentCrc = 3988292384 ^ currentCrc >>> 1;
          } else {
            currentCrc = currentCrc >>> 1;
          }
        }
        crcTable[i] = currentCrc;
      }
    })();
    var CrcCalculator = module.exports = function() {
      this._crc = -1;
    };
    CrcCalculator.prototype.write = function(data) {
      for (let i = 0; i < data.length; i++) {
        this._crc = crcTable[(this._crc ^ data[i]) & 255] ^ this._crc >>> 8;
      }
      return true;
    };
    CrcCalculator.prototype.crc32 = function() {
      return this._crc ^ -1;
    };
    CrcCalculator.crc32 = function(buf) {
      let crc = -1;
      for (let i = 0; i < buf.length; i++) {
        crc = crcTable[(crc ^ buf[i]) & 255] ^ crc >>> 8;
      }
      return crc ^ -1;
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/parser.js
var require_parser = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/parser.js"(exports, module) {
    "use strict";
    var constants = require_constants();
    var CrcCalculator = require_crc();
    var Parser = module.exports = function(options, dependencies) {
      this._options = options;
      options.checkCRC = options.checkCRC !== false;
      this._hasIHDR = false;
      this._hasIEND = false;
      this._emittedHeadersFinished = false;
      this._palette = [];
      this._colorType = 0;
      this._chunks = {};
      this._chunks[constants.TYPE_IHDR] = this._handleIHDR.bind(this);
      this._chunks[constants.TYPE_IEND] = this._handleIEND.bind(this);
      this._chunks[constants.TYPE_IDAT] = this._handleIDAT.bind(this);
      this._chunks[constants.TYPE_PLTE] = this._handlePLTE.bind(this);
      this._chunks[constants.TYPE_tRNS] = this._handleTRNS.bind(this);
      this._chunks[constants.TYPE_gAMA] = this._handleGAMA.bind(this);
      this.read = dependencies.read;
      this.error = dependencies.error;
      this.metadata = dependencies.metadata;
      this.gamma = dependencies.gamma;
      this.transColor = dependencies.transColor;
      this.palette = dependencies.palette;
      this.parsed = dependencies.parsed;
      this.inflateData = dependencies.inflateData;
      this.finished = dependencies.finished;
      this.simpleTransparency = dependencies.simpleTransparency;
      this.headersFinished = dependencies.headersFinished || function() {
      };
    };
    Parser.prototype.start = function() {
      this.read(constants.PNG_SIGNATURE.length, this._parseSignature.bind(this));
    };
    Parser.prototype._parseSignature = function(data) {
      let signature = constants.PNG_SIGNATURE;
      for (let i = 0; i < signature.length; i++) {
        if (data[i] !== signature[i]) {
          this.error(new Error("Invalid file signature"));
          return;
        }
      }
      this.read(8, this._parseChunkBegin.bind(this));
    };
    Parser.prototype._parseChunkBegin = function(data) {
      let length = data.readUInt32BE(0);
      let type = data.readUInt32BE(4);
      let name = "";
      for (let i = 4; i < 8; i++) {
        name += String.fromCharCode(data[i]);
      }
      let ancillary = Boolean(data[4] & 32);
      if (!this._hasIHDR && type !== constants.TYPE_IHDR) {
        this.error(new Error("Expected IHDR on beggining"));
        return;
      }
      this._crc = new CrcCalculator();
      this._crc.write(Buffer.from(name));
      if (this._chunks[type]) {
        return this._chunks[type](length);
      }
      if (!ancillary) {
        this.error(new Error("Unsupported critical chunk type " + name));
        return;
      }
      this.read(length + 4, this._skipChunk.bind(this));
    };
    Parser.prototype._skipChunk = function() {
      this.read(8, this._parseChunkBegin.bind(this));
    };
    Parser.prototype._handleChunkEnd = function() {
      this.read(4, this._parseChunkEnd.bind(this));
    };
    Parser.prototype._parseChunkEnd = function(data) {
      let fileCrc = data.readInt32BE(0);
      let calcCrc = this._crc.crc32();
      if (this._options.checkCRC && calcCrc !== fileCrc) {
        this.error(new Error("Crc error - " + fileCrc + " - " + calcCrc));
        return;
      }
      if (!this._hasIEND) {
        this.read(8, this._parseChunkBegin.bind(this));
      }
    };
    Parser.prototype._handleIHDR = function(length) {
      this.read(length, this._parseIHDR.bind(this));
    };
    Parser.prototype._parseIHDR = function(data) {
      this._crc.write(data);
      let width = data.readUInt32BE(0);
      let height = data.readUInt32BE(4);
      let depth = data[8];
      let colorType = data[9];
      let compr = data[10];
      let filter = data[11];
      let interlace = data[12];
      if (depth !== 8 && depth !== 4 && depth !== 2 && depth !== 1 && depth !== 16) {
        this.error(new Error("Unsupported bit depth " + depth));
        return;
      }
      if (!(colorType in constants.COLORTYPE_TO_BPP_MAP)) {
        this.error(new Error("Unsupported color type"));
        return;
      }
      if (compr !== 0) {
        this.error(new Error("Unsupported compression method"));
        return;
      }
      if (filter !== 0) {
        this.error(new Error("Unsupported filter method"));
        return;
      }
      if (interlace !== 0 && interlace !== 1) {
        this.error(new Error("Unsupported interlace method"));
        return;
      }
      this._colorType = colorType;
      let bpp = constants.COLORTYPE_TO_BPP_MAP[this._colorType];
      this._hasIHDR = true;
      this.metadata({
        width,
        height,
        depth,
        interlace: Boolean(interlace),
        palette: Boolean(colorType & constants.COLORTYPE_PALETTE),
        color: Boolean(colorType & constants.COLORTYPE_COLOR),
        alpha: Boolean(colorType & constants.COLORTYPE_ALPHA),
        bpp,
        colorType
      });
      this._handleChunkEnd();
    };
    Parser.prototype._handlePLTE = function(length) {
      this.read(length, this._parsePLTE.bind(this));
    };
    Parser.prototype._parsePLTE = function(data) {
      this._crc.write(data);
      let entries = Math.floor(data.length / 3);
      for (let i = 0; i < entries; i++) {
        this._palette.push([data[i * 3], data[i * 3 + 1], data[i * 3 + 2], 255]);
      }
      this.palette(this._palette);
      this._handleChunkEnd();
    };
    Parser.prototype._handleTRNS = function(length) {
      this.simpleTransparency();
      this.read(length, this._parseTRNS.bind(this));
    };
    Parser.prototype._parseTRNS = function(data) {
      this._crc.write(data);
      if (this._colorType === constants.COLORTYPE_PALETTE_COLOR) {
        if (this._palette.length === 0) {
          this.error(new Error("Transparency chunk must be after palette"));
          return;
        }
        if (data.length > this._palette.length) {
          this.error(new Error("More transparent colors than palette size"));
          return;
        }
        for (let i = 0; i < data.length; i++) {
          this._palette[i][3] = data[i];
        }
        this.palette(this._palette);
      }
      if (this._colorType === constants.COLORTYPE_GRAYSCALE) {
        this.transColor([data.readUInt16BE(0)]);
      }
      if (this._colorType === constants.COLORTYPE_COLOR) {
        this.transColor([
          data.readUInt16BE(0),
          data.readUInt16BE(2),
          data.readUInt16BE(4)
        ]);
      }
      this._handleChunkEnd();
    };
    Parser.prototype._handleGAMA = function(length) {
      this.read(length, this._parseGAMA.bind(this));
    };
    Parser.prototype._parseGAMA = function(data) {
      this._crc.write(data);
      this.gamma(data.readUInt32BE(0) / constants.GAMMA_DIVISION);
      this._handleChunkEnd();
    };
    Parser.prototype._handleIDAT = function(length) {
      if (!this._emittedHeadersFinished) {
        this._emittedHeadersFinished = true;
        this.headersFinished();
      }
      this.read(-length, this._parseIDAT.bind(this, length));
    };
    Parser.prototype._parseIDAT = function(length, data) {
      this._crc.write(data);
      if (this._colorType === constants.COLORTYPE_PALETTE_COLOR && this._palette.length === 0) {
        throw new Error("Expected palette not found");
      }
      this.inflateData(data);
      let leftOverLength = length - data.length;
      if (leftOverLength > 0) {
        this._handleIDAT(leftOverLength);
      } else {
        this._handleChunkEnd();
      }
    };
    Parser.prototype._handleIEND = function(length) {
      this.read(length, this._parseIEND.bind(this));
    };
    Parser.prototype._parseIEND = function(data) {
      this._crc.write(data);
      this._hasIEND = true;
      this._handleChunkEnd();
      if (this.finished) {
        this.finished();
      }
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/bitmapper.js
var require_bitmapper = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/bitmapper.js"(exports) {
    "use strict";
    var interlaceUtils = require_interlace();
    var pixelBppMapper = [
      // 0 - dummy entry
      function() {
      },
      // 1 - L
      // 0: 0, 1: 0, 2: 0, 3: 0xff
      function(pxData, data, pxPos, rawPos) {
        if (rawPos === data.length) {
          throw new Error("Ran out of data");
        }
        let pixel = data[rawPos];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = 255;
      },
      // 2 - LA
      // 0: 0, 1: 0, 2: 0, 3: 1
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 1 >= data.length) {
          throw new Error("Ran out of data");
        }
        let pixel = data[rawPos];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = data[rawPos + 1];
      },
      // 3 - RGB
      // 0: 0, 1: 1, 2: 2, 3: 0xff
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 2 >= data.length) {
          throw new Error("Ran out of data");
        }
        pxData[pxPos] = data[rawPos];
        pxData[pxPos + 1] = data[rawPos + 1];
        pxData[pxPos + 2] = data[rawPos + 2];
        pxData[pxPos + 3] = 255;
      },
      // 4 - RGBA
      // 0: 0, 1: 1, 2: 2, 3: 3
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 3 >= data.length) {
          throw new Error("Ran out of data");
        }
        pxData[pxPos] = data[rawPos];
        pxData[pxPos + 1] = data[rawPos + 1];
        pxData[pxPos + 2] = data[rawPos + 2];
        pxData[pxPos + 3] = data[rawPos + 3];
      }
    ];
    var pixelBppCustomMapper = [
      // 0 - dummy entry
      function() {
      },
      // 1 - L
      // 0: 0, 1: 0, 2: 0, 3: 0xff
      function(pxData, pixelData, pxPos, maxBit) {
        let pixel = pixelData[0];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = maxBit;
      },
      // 2 - LA
      // 0: 0, 1: 0, 2: 0, 3: 1
      function(pxData, pixelData, pxPos) {
        let pixel = pixelData[0];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = pixelData[1];
      },
      // 3 - RGB
      // 0: 0, 1: 1, 2: 2, 3: 0xff
      function(pxData, pixelData, pxPos, maxBit) {
        pxData[pxPos] = pixelData[0];
        pxData[pxPos + 1] = pixelData[1];
        pxData[pxPos + 2] = pixelData[2];
        pxData[pxPos + 3] = maxBit;
      },
      // 4 - RGBA
      // 0: 0, 1: 1, 2: 2, 3: 3
      function(pxData, pixelData, pxPos) {
        pxData[pxPos] = pixelData[0];
        pxData[pxPos + 1] = pixelData[1];
        pxData[pxPos + 2] = pixelData[2];
        pxData[pxPos + 3] = pixelData[3];
      }
    ];
    function bitRetriever(data, depth) {
      let leftOver = [];
      let i = 0;
      function split() {
        if (i === data.length) {
          throw new Error("Ran out of data");
        }
        let byte = data[i];
        i++;
        let byte8, byte7, byte6, byte5, byte4, byte3, byte2, byte1;
        switch (depth) {
          default:
            throw new Error("unrecognised depth");
          case 16:
            byte2 = data[i];
            i++;
            leftOver.push((byte << 8) + byte2);
            break;
          case 4:
            byte2 = byte & 15;
            byte1 = byte >> 4;
            leftOver.push(byte1, byte2);
            break;
          case 2:
            byte4 = byte & 3;
            byte3 = byte >> 2 & 3;
            byte2 = byte >> 4 & 3;
            byte1 = byte >> 6 & 3;
            leftOver.push(byte1, byte2, byte3, byte4);
            break;
          case 1:
            byte8 = byte & 1;
            byte7 = byte >> 1 & 1;
            byte6 = byte >> 2 & 1;
            byte5 = byte >> 3 & 1;
            byte4 = byte >> 4 & 1;
            byte3 = byte >> 5 & 1;
            byte2 = byte >> 6 & 1;
            byte1 = byte >> 7 & 1;
            leftOver.push(byte1, byte2, byte3, byte4, byte5, byte6, byte7, byte8);
            break;
        }
      }
      __name(split, "split");
      return {
        get: /* @__PURE__ */ __name(function(count) {
          while (leftOver.length < count) {
            split();
          }
          let returner = leftOver.slice(0, count);
          leftOver = leftOver.slice(count);
          return returner;
        }, "get"),
        resetAfterLine: /* @__PURE__ */ __name(function() {
          leftOver.length = 0;
        }, "resetAfterLine"),
        end: /* @__PURE__ */ __name(function() {
          if (i !== data.length) {
            throw new Error("extra data found");
          }
        }, "end")
      };
    }
    __name(bitRetriever, "bitRetriever");
    function mapImage8Bit(image, pxData, getPxPos, bpp, data, rawPos) {
      let imageWidth = image.width;
      let imageHeight = image.height;
      let imagePass = image.index;
      for (let y = 0; y < imageHeight; y++) {
        for (let x = 0; x < imageWidth; x++) {
          let pxPos = getPxPos(x, y, imagePass);
          pixelBppMapper[bpp](pxData, data, pxPos, rawPos);
          rawPos += bpp;
        }
      }
      return rawPos;
    }
    __name(mapImage8Bit, "mapImage8Bit");
    function mapImageCustomBit(image, pxData, getPxPos, bpp, bits, maxBit) {
      let imageWidth = image.width;
      let imageHeight = image.height;
      let imagePass = image.index;
      for (let y = 0; y < imageHeight; y++) {
        for (let x = 0; x < imageWidth; x++) {
          let pixelData = bits.get(bpp);
          let pxPos = getPxPos(x, y, imagePass);
          pixelBppCustomMapper[bpp](pxData, pixelData, pxPos, maxBit);
        }
        bits.resetAfterLine();
      }
    }
    __name(mapImageCustomBit, "mapImageCustomBit");
    exports.dataToBitMap = function(data, bitmapInfo) {
      let width = bitmapInfo.width;
      let height = bitmapInfo.height;
      let depth = bitmapInfo.depth;
      let bpp = bitmapInfo.bpp;
      let interlace = bitmapInfo.interlace;
      let bits;
      if (depth !== 8) {
        bits = bitRetriever(data, depth);
      }
      let pxData;
      if (depth <= 8) {
        pxData = Buffer.alloc(width * height * 4);
      } else {
        pxData = new Uint16Array(width * height * 4);
      }
      let maxBit = Math.pow(2, depth) - 1;
      let rawPos = 0;
      let images;
      let getPxPos;
      if (interlace) {
        images = interlaceUtils.getImagePasses(width, height);
        getPxPos = interlaceUtils.getInterlaceIterator(width, height);
      } else {
        let nonInterlacedPxPos = 0;
        getPxPos = /* @__PURE__ */ __name(function() {
          let returner = nonInterlacedPxPos;
          nonInterlacedPxPos += 4;
          return returner;
        }, "getPxPos");
        images = [{ width, height }];
      }
      for (let imageIndex = 0; imageIndex < images.length; imageIndex++) {
        if (depth === 8) {
          rawPos = mapImage8Bit(
            images[imageIndex],
            pxData,
            getPxPos,
            bpp,
            data,
            rawPos
          );
        } else {
          mapImageCustomBit(
            images[imageIndex],
            pxData,
            getPxPos,
            bpp,
            bits,
            maxBit
          );
        }
      }
      if (depth === 8) {
        if (rawPos !== data.length) {
          throw new Error("extra data found");
        }
      } else {
        bits.end();
      }
      return pxData;
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/format-normaliser.js
var require_format_normaliser = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/format-normaliser.js"(exports, module) {
    "use strict";
    function dePalette(indata, outdata, width, height, palette) {
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let color = palette[indata[pxPos]];
          if (!color) {
            throw new Error("index " + indata[pxPos] + " not in palette");
          }
          for (let i = 0; i < 4; i++) {
            outdata[pxPos + i] = color[i];
          }
          pxPos += 4;
        }
      }
    }
    __name(dePalette, "dePalette");
    function replaceTransparentColor(indata, outdata, width, height, transColor) {
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let makeTrans = false;
          if (transColor.length === 1) {
            if (transColor[0] === indata[pxPos]) {
              makeTrans = true;
            }
          } else if (transColor[0] === indata[pxPos] && transColor[1] === indata[pxPos + 1] && transColor[2] === indata[pxPos + 2]) {
            makeTrans = true;
          }
          if (makeTrans) {
            for (let i = 0; i < 4; i++) {
              outdata[pxPos + i] = 0;
            }
          }
          pxPos += 4;
        }
      }
    }
    __name(replaceTransparentColor, "replaceTransparentColor");
    function scaleDepth(indata, outdata, width, height, depth) {
      let maxOutSample = 255;
      let maxInSample = Math.pow(2, depth) - 1;
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          for (let i = 0; i < 4; i++) {
            outdata[pxPos + i] = Math.floor(
              indata[pxPos + i] * maxOutSample / maxInSample + 0.5
            );
          }
          pxPos += 4;
        }
      }
    }
    __name(scaleDepth, "scaleDepth");
    module.exports = function(indata, imageData) {
      let depth = imageData.depth;
      let width = imageData.width;
      let height = imageData.height;
      let colorType = imageData.colorType;
      let transColor = imageData.transColor;
      let palette = imageData.palette;
      let outdata = indata;
      if (colorType === 3) {
        dePalette(indata, outdata, width, height, palette);
      } else {
        if (transColor) {
          replaceTransparentColor(indata, outdata, width, height, transColor);
        }
        if (depth !== 8) {
          if (depth === 16) {
            outdata = Buffer.alloc(width * height * 4);
          }
          scaleDepth(indata, outdata, width, height, depth);
        }
      }
      return outdata;
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/parser-async.js
var require_parser_async = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/parser-async.js"(exports, module) {
    "use strict";
    var util = require_util();
    var zlib = require_zlib();
    var ChunkStream = require_chunkstream();
    var FilterAsync = require_filter_parse_async();
    var Parser = require_parser();
    var bitmapper = require_bitmapper();
    var formatNormaliser = require_format_normaliser();
    var ParserAsync = module.exports = function(options) {
      ChunkStream.call(this);
      this._parser = new Parser(options, {
        read: this.read.bind(this),
        error: this._handleError.bind(this),
        metadata: this._handleMetaData.bind(this),
        gamma: this.emit.bind(this, "gamma"),
        palette: this._handlePalette.bind(this),
        transColor: this._handleTransColor.bind(this),
        finished: this._finished.bind(this),
        inflateData: this._inflateData.bind(this),
        simpleTransparency: this._simpleTransparency.bind(this),
        headersFinished: this._headersFinished.bind(this)
      });
      this._options = options;
      this.writable = true;
      this._parser.start();
    };
    util.inherits(ParserAsync, ChunkStream);
    ParserAsync.prototype._handleError = function(err) {
      this.emit("error", err);
      this.writable = false;
      this.destroy();
      if (this._inflate && this._inflate.destroy) {
        this._inflate.destroy();
      }
      if (this._filter) {
        this._filter.destroy();
        this._filter.on("error", function() {
        });
      }
      this.errord = true;
    };
    ParserAsync.prototype._inflateData = function(data) {
      if (!this._inflate) {
        if (this._bitmapInfo.interlace) {
          this._inflate = zlib.createInflate();
          this._inflate.on("error", this.emit.bind(this, "error"));
          this._filter.on("complete", this._complete.bind(this));
          this._inflate.pipe(this._filter);
        } else {
          let rowSize = (this._bitmapInfo.width * this._bitmapInfo.bpp * this._bitmapInfo.depth + 7 >> 3) + 1;
          let imageSize = rowSize * this._bitmapInfo.height;
          let chunkSize = Math.max(imageSize, zlib.Z_MIN_CHUNK);
          this._inflate = zlib.createInflate({ chunkSize });
          let leftToInflate = imageSize;
          let emitError = this.emit.bind(this, "error");
          this._inflate.on("error", function(err) {
            if (!leftToInflate) {
              return;
            }
            emitError(err);
          });
          this._filter.on("complete", this._complete.bind(this));
          let filterWrite = this._filter.write.bind(this._filter);
          this._inflate.on("data", function(chunk) {
            if (!leftToInflate) {
              return;
            }
            if (chunk.length > leftToInflate) {
              chunk = chunk.slice(0, leftToInflate);
            }
            leftToInflate -= chunk.length;
            filterWrite(chunk);
          });
          this._inflate.on("end", this._filter.end.bind(this._filter));
        }
      }
      this._inflate.write(data);
    };
    ParserAsync.prototype._handleMetaData = function(metaData) {
      this._metaData = metaData;
      this._bitmapInfo = Object.create(metaData);
      this._filter = new FilterAsync(this._bitmapInfo);
    };
    ParserAsync.prototype._handleTransColor = function(transColor) {
      this._bitmapInfo.transColor = transColor;
    };
    ParserAsync.prototype._handlePalette = function(palette) {
      this._bitmapInfo.palette = palette;
    };
    ParserAsync.prototype._simpleTransparency = function() {
      this._metaData.alpha = true;
    };
    ParserAsync.prototype._headersFinished = function() {
      this.emit("metadata", this._metaData);
    };
    ParserAsync.prototype._finished = function() {
      if (this.errord) {
        return;
      }
      if (!this._inflate) {
        this.emit("error", "No Inflate block");
      } else {
        this._inflate.end();
      }
    };
    ParserAsync.prototype._complete = function(filteredData) {
      if (this.errord) {
        return;
      }
      let normalisedBitmapData;
      try {
        let bitmapData = bitmapper.dataToBitMap(filteredData, this._bitmapInfo);
        normalisedBitmapData = formatNormaliser(bitmapData, this._bitmapInfo);
        bitmapData = null;
      } catch (ex) {
        this._handleError(ex);
        return;
      }
      this.emit("parsed", normalisedBitmapData);
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/bitpacker.js
var require_bitpacker = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/bitpacker.js"(exports, module) {
    "use strict";
    var constants = require_constants();
    module.exports = function(dataIn, width, height, options) {
      let outHasAlpha = [constants.COLORTYPE_COLOR_ALPHA, constants.COLORTYPE_ALPHA].indexOf(
        options.colorType
      ) !== -1;
      if (options.colorType === options.inputColorType) {
        let bigEndian = (function() {
          let buffer = new ArrayBuffer(2);
          new DataView(buffer).setInt16(
            0,
            256,
            true
            /* littleEndian */
          );
          return new Int16Array(buffer)[0] !== 256;
        })();
        if (options.bitDepth === 8 || options.bitDepth === 16 && bigEndian) {
          return dataIn;
        }
      }
      let data = options.bitDepth !== 16 ? dataIn : new Uint16Array(dataIn.buffer);
      let maxValue = 255;
      let inBpp = constants.COLORTYPE_TO_BPP_MAP[options.inputColorType];
      if (inBpp === 4 && !options.inputHasAlpha) {
        inBpp = 3;
      }
      let outBpp = constants.COLORTYPE_TO_BPP_MAP[options.colorType];
      if (options.bitDepth === 16) {
        maxValue = 65535;
        outBpp *= 2;
      }
      let outData = Buffer.alloc(width * height * outBpp);
      let inIndex = 0;
      let outIndex = 0;
      let bgColor = options.bgColor || {};
      if (bgColor.red === void 0) {
        bgColor.red = maxValue;
      }
      if (bgColor.green === void 0) {
        bgColor.green = maxValue;
      }
      if (bgColor.blue === void 0) {
        bgColor.blue = maxValue;
      }
      function getRGBA() {
        let red;
        let green;
        let blue;
        let alpha = maxValue;
        switch (options.inputColorType) {
          case constants.COLORTYPE_COLOR_ALPHA:
            alpha = data[inIndex + 3];
            red = data[inIndex];
            green = data[inIndex + 1];
            blue = data[inIndex + 2];
            break;
          case constants.COLORTYPE_COLOR:
            red = data[inIndex];
            green = data[inIndex + 1];
            blue = data[inIndex + 2];
            break;
          case constants.COLORTYPE_ALPHA:
            alpha = data[inIndex + 1];
            red = data[inIndex];
            green = red;
            blue = red;
            break;
          case constants.COLORTYPE_GRAYSCALE:
            red = data[inIndex];
            green = red;
            blue = red;
            break;
          default:
            throw new Error(
              "input color type:" + options.inputColorType + " is not supported at present"
            );
        }
        if (options.inputHasAlpha) {
          if (!outHasAlpha) {
            alpha /= maxValue;
            red = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.red + alpha * red), 0),
              maxValue
            );
            green = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.green + alpha * green), 0),
              maxValue
            );
            blue = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.blue + alpha * blue), 0),
              maxValue
            );
          }
        }
        return { red, green, blue, alpha };
      }
      __name(getRGBA, "getRGBA");
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          let rgba = getRGBA(data, inIndex);
          switch (options.colorType) {
            case constants.COLORTYPE_COLOR_ALPHA:
            case constants.COLORTYPE_COLOR:
              if (options.bitDepth === 8) {
                outData[outIndex] = rgba.red;
                outData[outIndex + 1] = rgba.green;
                outData[outIndex + 2] = rgba.blue;
                if (outHasAlpha) {
                  outData[outIndex + 3] = rgba.alpha;
                }
              } else {
                outData.writeUInt16BE(rgba.red, outIndex);
                outData.writeUInt16BE(rgba.green, outIndex + 2);
                outData.writeUInt16BE(rgba.blue, outIndex + 4);
                if (outHasAlpha) {
                  outData.writeUInt16BE(rgba.alpha, outIndex + 6);
                }
              }
              break;
            case constants.COLORTYPE_ALPHA:
            case constants.COLORTYPE_GRAYSCALE: {
              let grayscale = (rgba.red + rgba.green + rgba.blue) / 3;
              if (options.bitDepth === 8) {
                outData[outIndex] = grayscale;
                if (outHasAlpha) {
                  outData[outIndex + 1] = rgba.alpha;
                }
              } else {
                outData.writeUInt16BE(grayscale, outIndex);
                if (outHasAlpha) {
                  outData.writeUInt16BE(rgba.alpha, outIndex + 2);
                }
              }
              break;
            }
            default:
              throw new Error("unrecognised color Type " + options.colorType);
          }
          inIndex += inBpp;
          outIndex += outBpp;
        }
      }
      return outData;
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/filter-pack.js
var require_filter_pack = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/filter-pack.js"(exports, module) {
    "use strict";
    var paethPredictor = require_paeth_predictor();
    function filterNone(pxData, pxPos, byteWidth, rawData, rawPos) {
      for (let x = 0; x < byteWidth; x++) {
        rawData[rawPos + x] = pxData[pxPos + x];
      }
    }
    __name(filterNone, "filterNone");
    function filterSumNone(pxData, pxPos, byteWidth) {
      let sum = 0;
      let length = pxPos + byteWidth;
      for (let i = pxPos; i < length; i++) {
        sum += Math.abs(pxData[i]);
      }
      return sum;
    }
    __name(filterSumNone, "filterSumNone");
    function filterSub(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let val = pxData[pxPos + x] - left;
        rawData[rawPos + x] = val;
      }
    }
    __name(filterSub, "filterSub");
    function filterSumSub(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let val = pxData[pxPos + x] - left;
        sum += Math.abs(val);
      }
      return sum;
    }
    __name(filterSumSub, "filterSumSub");
    function filterUp(pxData, pxPos, byteWidth, rawData, rawPos) {
      for (let x = 0; x < byteWidth; x++) {
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let val = pxData[pxPos + x] - up;
        rawData[rawPos + x] = val;
      }
    }
    __name(filterUp, "filterUp");
    function filterSumUp(pxData, pxPos, byteWidth) {
      let sum = 0;
      let length = pxPos + byteWidth;
      for (let x = pxPos; x < length; x++) {
        let up = pxPos > 0 ? pxData[x - byteWidth] : 0;
        let val = pxData[x] - up;
        sum += Math.abs(val);
      }
      return sum;
    }
    __name(filterSumUp, "filterSumUp");
    function filterAvg(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let val = pxData[pxPos + x] - (left + up >> 1);
        rawData[rawPos + x] = val;
      }
    }
    __name(filterAvg, "filterAvg");
    function filterSumAvg(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let val = pxData[pxPos + x] - (left + up >> 1);
        sum += Math.abs(val);
      }
      return sum;
    }
    __name(filterSumAvg, "filterSumAvg");
    function filterPaeth(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let upleft = pxPos > 0 && x >= bpp ? pxData[pxPos + x - (byteWidth + bpp)] : 0;
        let val = pxData[pxPos + x] - paethPredictor(left, up, upleft);
        rawData[rawPos + x] = val;
      }
    }
    __name(filterPaeth, "filterPaeth");
    function filterSumPaeth(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x = 0; x < byteWidth; x++) {
        let left = x >= bpp ? pxData[pxPos + x - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x - byteWidth] : 0;
        let upleft = pxPos > 0 && x >= bpp ? pxData[pxPos + x - (byteWidth + bpp)] : 0;
        let val = pxData[pxPos + x] - paethPredictor(left, up, upleft);
        sum += Math.abs(val);
      }
      return sum;
    }
    __name(filterSumPaeth, "filterSumPaeth");
    var filters2 = {
      0: filterNone,
      1: filterSub,
      2: filterUp,
      3: filterAvg,
      4: filterPaeth
    };
    var filterSums = {
      0: filterSumNone,
      1: filterSumSub,
      2: filterSumUp,
      3: filterSumAvg,
      4: filterSumPaeth
    };
    module.exports = function(pxData, width, height, options, bpp) {
      let filterTypes;
      if (!("filterType" in options) || options.filterType === -1) {
        filterTypes = [0, 1, 2, 3, 4];
      } else if (typeof options.filterType === "number") {
        filterTypes = [options.filterType];
      } else {
        throw new Error("unrecognised filter types");
      }
      if (options.bitDepth === 16) {
        bpp *= 2;
      }
      let byteWidth = width * bpp;
      let rawPos = 0;
      let pxPos = 0;
      let rawData = Buffer.alloc((byteWidth + 1) * height);
      let sel = filterTypes[0];
      for (let y = 0; y < height; y++) {
        if (filterTypes.length > 1) {
          let min = Infinity;
          for (let i = 0; i < filterTypes.length; i++) {
            let sum = filterSums[filterTypes[i]](pxData, pxPos, byteWidth, bpp);
            if (sum < min) {
              sel = filterTypes[i];
              min = sum;
            }
          }
        }
        rawData[rawPos] = sel;
        rawPos++;
        filters2[sel](pxData, pxPos, byteWidth, rawData, rawPos, bpp);
        rawPos += byteWidth;
        pxPos += byteWidth;
      }
      return rawData;
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/packer.js
var require_packer = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/packer.js"(exports, module) {
    "use strict";
    var constants = require_constants();
    var CrcStream = require_crc();
    var bitPacker = require_bitpacker();
    var filter = require_filter_pack();
    var zlib = require_zlib();
    var Packer = module.exports = function(options) {
      this._options = options;
      options.deflateChunkSize = options.deflateChunkSize || 32 * 1024;
      options.deflateLevel = options.deflateLevel != null ? options.deflateLevel : 9;
      options.deflateStrategy = options.deflateStrategy != null ? options.deflateStrategy : 3;
      options.inputHasAlpha = options.inputHasAlpha != null ? options.inputHasAlpha : true;
      options.deflateFactory = options.deflateFactory || zlib.createDeflate;
      options.bitDepth = options.bitDepth || 8;
      options.colorType = typeof options.colorType === "number" ? options.colorType : constants.COLORTYPE_COLOR_ALPHA;
      options.inputColorType = typeof options.inputColorType === "number" ? options.inputColorType : constants.COLORTYPE_COLOR_ALPHA;
      if ([
        constants.COLORTYPE_GRAYSCALE,
        constants.COLORTYPE_COLOR,
        constants.COLORTYPE_COLOR_ALPHA,
        constants.COLORTYPE_ALPHA
      ].indexOf(options.colorType) === -1) {
        throw new Error(
          "option color type:" + options.colorType + " is not supported at present"
        );
      }
      if ([
        constants.COLORTYPE_GRAYSCALE,
        constants.COLORTYPE_COLOR,
        constants.COLORTYPE_COLOR_ALPHA,
        constants.COLORTYPE_ALPHA
      ].indexOf(options.inputColorType) === -1) {
        throw new Error(
          "option input color type:" + options.inputColorType + " is not supported at present"
        );
      }
      if (options.bitDepth !== 8 && options.bitDepth !== 16) {
        throw new Error(
          "option bit depth:" + options.bitDepth + " is not supported at present"
        );
      }
    };
    Packer.prototype.getDeflateOptions = function() {
      return {
        chunkSize: this._options.deflateChunkSize,
        level: this._options.deflateLevel,
        strategy: this._options.deflateStrategy
      };
    };
    Packer.prototype.createDeflate = function() {
      return this._options.deflateFactory(this.getDeflateOptions());
    };
    Packer.prototype.filterData = function(data, width, height) {
      let packedData = bitPacker(data, width, height, this._options);
      let bpp = constants.COLORTYPE_TO_BPP_MAP[this._options.colorType];
      let filteredData = filter(packedData, width, height, this._options, bpp);
      return filteredData;
    };
    Packer.prototype._packChunk = function(type, data) {
      let len = data ? data.length : 0;
      let buf = Buffer.alloc(len + 12);
      buf.writeUInt32BE(len, 0);
      buf.writeUInt32BE(type, 4);
      if (data) {
        data.copy(buf, 8);
      }
      buf.writeInt32BE(
        CrcStream.crc32(buf.slice(4, buf.length - 4)),
        buf.length - 4
      );
      return buf;
    };
    Packer.prototype.packGAMA = function(gamma) {
      let buf = Buffer.alloc(4);
      buf.writeUInt32BE(Math.floor(gamma * constants.GAMMA_DIVISION), 0);
      return this._packChunk(constants.TYPE_gAMA, buf);
    };
    Packer.prototype.packIHDR = function(width, height) {
      let buf = Buffer.alloc(13);
      buf.writeUInt32BE(width, 0);
      buf.writeUInt32BE(height, 4);
      buf[8] = this._options.bitDepth;
      buf[9] = this._options.colorType;
      buf[10] = 0;
      buf[11] = 0;
      buf[12] = 0;
      return this._packChunk(constants.TYPE_IHDR, buf);
    };
    Packer.prototype.packIDAT = function(data) {
      return this._packChunk(constants.TYPE_IDAT, data);
    };
    Packer.prototype.packIEND = function() {
      return this._packChunk(constants.TYPE_IEND, null);
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/packer-async.js
var require_packer_async = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/packer-async.js"(exports, module) {
    "use strict";
    var util = require_util();
    var Stream = require_stream();
    var constants = require_constants();
    var Packer = require_packer();
    var PackerAsync = module.exports = function(opt) {
      Stream.call(this);
      let options = opt || {};
      this._packer = new Packer(options);
      this._deflate = this._packer.createDeflate();
      this.readable = true;
    };
    util.inherits(PackerAsync, Stream);
    PackerAsync.prototype.pack = function(data, width, height, gamma) {
      this.emit("data", Buffer.from(constants.PNG_SIGNATURE));
      this.emit("data", this._packer.packIHDR(width, height));
      if (gamma) {
        this.emit("data", this._packer.packGAMA(gamma));
      }
      let filteredData = this._packer.filterData(data, width, height);
      this._deflate.on("error", this.emit.bind(this, "error"));
      this._deflate.on(
        "data",
        function(compressedData) {
          this.emit("data", this._packer.packIDAT(compressedData));
        }.bind(this)
      );
      this._deflate.on(
        "end",
        function() {
          this.emit("data", this._packer.packIEND());
          this.emit("end");
        }.bind(this)
      );
      this._deflate.end(filteredData);
    };
  }
});

// node-built-in-modules:assert
import libDefault5 from "assert";
var require_assert = __commonJS({
  "node-built-in-modules:assert"(exports, module) {
    module.exports = libDefault5;
  }
});

// node-built-in-modules:buffer
import libDefault6 from "buffer";
var require_buffer = __commonJS({
  "node-built-in-modules:buffer"(exports, module) {
    module.exports = libDefault6;
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/sync-inflate.js
var require_sync_inflate = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/sync-inflate.js"(exports, module) {
    "use strict";
    var assert = require_assert().ok;
    var zlib = require_zlib();
    var util = require_util();
    var kMaxLength = require_buffer().kMaxLength;
    function Inflate(opts) {
      if (!(this instanceof Inflate)) {
        return new Inflate(opts);
      }
      if (opts && opts.chunkSize < zlib.Z_MIN_CHUNK) {
        opts.chunkSize = zlib.Z_MIN_CHUNK;
      }
      zlib.Inflate.call(this, opts);
      this._offset = this._offset === void 0 ? this._outOffset : this._offset;
      this._buffer = this._buffer || this._outBuffer;
      if (opts && opts.maxLength != null) {
        this._maxLength = opts.maxLength;
      }
    }
    __name(Inflate, "Inflate");
    function createInflate(opts) {
      return new Inflate(opts);
    }
    __name(createInflate, "createInflate");
    function _close(engine, callback) {
      if (callback) {
        process.nextTick(callback);
      }
      if (!engine._handle) {
        return;
      }
      engine._handle.close();
      engine._handle = null;
    }
    __name(_close, "_close");
    Inflate.prototype._processChunk = function(chunk, flushFlag, asyncCb) {
      if (typeof asyncCb === "function") {
        return zlib.Inflate._processChunk.call(this, chunk, flushFlag, asyncCb);
      }
      let self = this;
      let availInBefore = chunk && chunk.length;
      let availOutBefore = this._chunkSize - this._offset;
      let leftToInflate = this._maxLength;
      let inOff = 0;
      let buffers = [];
      let nread = 0;
      let error;
      this.on("error", function(err) {
        error = err;
      });
      function handleChunk(availInAfter, availOutAfter) {
        if (self._hadError) {
          return;
        }
        let have = availOutBefore - availOutAfter;
        assert(have >= 0, "have should not go down");
        if (have > 0) {
          let out = self._buffer.slice(self._offset, self._offset + have);
          self._offset += have;
          if (out.length > leftToInflate) {
            out = out.slice(0, leftToInflate);
          }
          buffers.push(out);
          nread += out.length;
          leftToInflate -= out.length;
          if (leftToInflate === 0) {
            return false;
          }
        }
        if (availOutAfter === 0 || self._offset >= self._chunkSize) {
          availOutBefore = self._chunkSize;
          self._offset = 0;
          self._buffer = Buffer.allocUnsafe(self._chunkSize);
        }
        if (availOutAfter === 0) {
          inOff += availInBefore - availInAfter;
          availInBefore = availInAfter;
          return true;
        }
        return false;
      }
      __name(handleChunk, "handleChunk");
      assert(this._handle, "zlib binding closed");
      let res;
      do {
        res = this._handle.writeSync(
          flushFlag,
          chunk,
          // in
          inOff,
          // in_off
          availInBefore,
          // in_len
          this._buffer,
          // out
          this._offset,
          //out_off
          availOutBefore
        );
        res = res || this._writeState;
      } while (!this._hadError && handleChunk(res[0], res[1]));
      if (this._hadError) {
        throw error;
      }
      if (nread >= kMaxLength) {
        _close(this);
        throw new RangeError(
          "Cannot create final Buffer. It would be larger than 0x" + kMaxLength.toString(16) + " bytes"
        );
      }
      let buf = Buffer.concat(buffers, nread);
      _close(this);
      return buf;
    };
    util.inherits(Inflate, zlib.Inflate);
    function zlibBufferSync(engine, buffer) {
      if (typeof buffer === "string") {
        buffer = Buffer.from(buffer);
      }
      if (!(buffer instanceof Buffer)) {
        throw new TypeError("Not a string or buffer");
      }
      let flushFlag = engine._finishFlushFlag;
      if (flushFlag == null) {
        flushFlag = zlib.Z_FINISH;
      }
      return engine._processChunk(buffer, flushFlag);
    }
    __name(zlibBufferSync, "zlibBufferSync");
    function inflateSync(buffer, opts) {
      return zlibBufferSync(new Inflate(opts), buffer);
    }
    __name(inflateSync, "inflateSync");
    module.exports = exports = inflateSync;
    exports.Inflate = Inflate;
    exports.createInflate = createInflate;
    exports.inflateSync = inflateSync;
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/sync-reader.js
var require_sync_reader = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/sync-reader.js"(exports, module) {
    "use strict";
    var SyncReader = module.exports = function(buffer) {
      this._buffer = buffer;
      this._reads = [];
    };
    SyncReader.prototype.read = function(length, callback) {
      this._reads.push({
        length: Math.abs(length),
        // if length < 0 then at most this length
        allowLess: length < 0,
        func: callback
      });
    };
    SyncReader.prototype.process = function() {
      while (this._reads.length > 0 && this._buffer.length) {
        let read = this._reads[0];
        if (this._buffer.length && (this._buffer.length >= read.length || read.allowLess)) {
          this._reads.shift();
          let buf = this._buffer;
          this._buffer = buf.slice(read.length);
          read.func.call(this, buf.slice(0, read.length));
        } else {
          break;
        }
      }
      if (this._reads.length > 0) {
        return new Error("There are some read requests waitng on finished stream");
      }
      if (this._buffer.length > 0) {
        return new Error("unrecognised content at end of stream");
      }
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/filter-parse-sync.js
var require_filter_parse_sync = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/filter-parse-sync.js"(exports) {
    "use strict";
    var SyncReader = require_sync_reader();
    var Filter = require_filter_parse();
    exports.process = function(inBuffer, bitmapInfo) {
      let outBuffers = [];
      let reader = new SyncReader(inBuffer);
      let filter = new Filter(bitmapInfo, {
        read: reader.read.bind(reader),
        write: /* @__PURE__ */ __name(function(bufferPart) {
          outBuffers.push(bufferPart);
        }, "write"),
        complete: /* @__PURE__ */ __name(function() {
        }, "complete")
      });
      filter.start();
      reader.process();
      return Buffer.concat(outBuffers);
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/parser-sync.js
var require_parser_sync = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/parser-sync.js"(exports, module) {
    "use strict";
    var hasSyncZlib = true;
    var zlib = require_zlib();
    var inflateSync = require_sync_inflate();
    if (!zlib.deflateSync) {
      hasSyncZlib = false;
    }
    var SyncReader = require_sync_reader();
    var FilterSync = require_filter_parse_sync();
    var Parser = require_parser();
    var bitmapper = require_bitmapper();
    var formatNormaliser = require_format_normaliser();
    module.exports = function(buffer, options) {
      if (!hasSyncZlib) {
        throw new Error(
          "To use the sync capability of this library in old node versions, please pin pngjs to v2.3.0"
        );
      }
      let err;
      function handleError(_err_) {
        err = _err_;
      }
      __name(handleError, "handleError");
      let metaData;
      function handleMetaData(_metaData_) {
        metaData = _metaData_;
      }
      __name(handleMetaData, "handleMetaData");
      function handleTransColor(transColor) {
        metaData.transColor = transColor;
      }
      __name(handleTransColor, "handleTransColor");
      function handlePalette(palette) {
        metaData.palette = palette;
      }
      __name(handlePalette, "handlePalette");
      function handleSimpleTransparency() {
        metaData.alpha = true;
      }
      __name(handleSimpleTransparency, "handleSimpleTransparency");
      let gamma;
      function handleGamma(_gamma_) {
        gamma = _gamma_;
      }
      __name(handleGamma, "handleGamma");
      let inflateDataList = [];
      function handleInflateData(inflatedData2) {
        inflateDataList.push(inflatedData2);
      }
      __name(handleInflateData, "handleInflateData");
      let reader = new SyncReader(buffer);
      let parser = new Parser(options, {
        read: reader.read.bind(reader),
        error: handleError,
        metadata: handleMetaData,
        gamma: handleGamma,
        palette: handlePalette,
        transColor: handleTransColor,
        inflateData: handleInflateData,
        simpleTransparency: handleSimpleTransparency
      });
      parser.start();
      reader.process();
      if (err) {
        throw err;
      }
      let inflateData = Buffer.concat(inflateDataList);
      inflateDataList.length = 0;
      let inflatedData;
      if (metaData.interlace) {
        inflatedData = zlib.inflateSync(inflateData);
      } else {
        let rowSize = (metaData.width * metaData.bpp * metaData.depth + 7 >> 3) + 1;
        let imageSize = rowSize * metaData.height;
        inflatedData = inflateSync(inflateData, {
          chunkSize: imageSize,
          maxLength: imageSize
        });
      }
      inflateData = null;
      if (!inflatedData || !inflatedData.length) {
        throw new Error("bad png - invalid inflate data response");
      }
      let unfilteredData = FilterSync.process(inflatedData, metaData);
      inflateData = null;
      let bitmapData = bitmapper.dataToBitMap(unfilteredData, metaData);
      unfilteredData = null;
      let normalisedBitmapData = formatNormaliser(bitmapData, metaData);
      metaData.data = normalisedBitmapData;
      metaData.gamma = gamma || 0;
      return metaData;
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/packer-sync.js
var require_packer_sync = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/packer-sync.js"(exports, module) {
    "use strict";
    var hasSyncZlib = true;
    var zlib = require_zlib();
    if (!zlib.deflateSync) {
      hasSyncZlib = false;
    }
    var constants = require_constants();
    var Packer = require_packer();
    module.exports = function(metaData, opt) {
      if (!hasSyncZlib) {
        throw new Error(
          "To use the sync capability of this library in old node versions, please pin pngjs to v2.3.0"
        );
      }
      let options = opt || {};
      let packer = new Packer(options);
      let chunks = [];
      chunks.push(Buffer.from(constants.PNG_SIGNATURE));
      chunks.push(packer.packIHDR(metaData.width, metaData.height));
      if (metaData.gamma) {
        chunks.push(packer.packGAMA(metaData.gamma));
      }
      let filteredData = packer.filterData(
        metaData.data,
        metaData.width,
        metaData.height
      );
      let compressedData = zlib.deflateSync(
        filteredData,
        packer.getDeflateOptions()
      );
      filteredData = null;
      if (!compressedData || !compressedData.length) {
        throw new Error("bad png - invalid compressed data response");
      }
      chunks.push(packer.packIDAT(compressedData));
      chunks.push(packer.packIEND());
      return Buffer.concat(chunks);
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/png-sync.js
var require_png_sync = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/png-sync.js"(exports) {
    "use strict";
    var parse = require_parser_sync();
    var pack = require_packer_sync();
    exports.read = function(buffer, options) {
      return parse(buffer, options || {});
    };
    exports.write = function(png, options) {
      return pack(png, options);
    };
  }
});

// node_modules/qrcode/node_modules/pngjs/lib/png.js
var require_png = __commonJS({
  "node_modules/qrcode/node_modules/pngjs/lib/png.js"(exports) {
    "use strict";
    var util = require_util();
    var Stream = require_stream();
    var Parser = require_parser_async();
    var Packer = require_packer_async();
    var PNGSync = require_png_sync();
    var PNG = exports.PNG = function(options) {
      Stream.call(this);
      options = options || {};
      this.width = options.width | 0;
      this.height = options.height | 0;
      this.data = this.width > 0 && this.height > 0 ? Buffer.alloc(4 * this.width * this.height) : null;
      if (options.fill && this.data) {
        this.data.fill(0);
      }
      this.gamma = 0;
      this.readable = this.writable = true;
      this._parser = new Parser(options);
      this._parser.on("error", this.emit.bind(this, "error"));
      this._parser.on("close", this._handleClose.bind(this));
      this._parser.on("metadata", this._metadata.bind(this));
      this._parser.on("gamma", this._gamma.bind(this));
      this._parser.on(
        "parsed",
        function(data) {
          this.data = data;
          this.emit("parsed", data);
        }.bind(this)
      );
      this._packer = new Packer(options);
      this._packer.on("data", this.emit.bind(this, "data"));
      this._packer.on("end", this.emit.bind(this, "end"));
      this._parser.on("close", this._handleClose.bind(this));
      this._packer.on("error", this.emit.bind(this, "error"));
    };
    util.inherits(PNG, Stream);
    PNG.sync = PNGSync;
    PNG.prototype.pack = function() {
      if (!this.data || !this.data.length) {
        this.emit("error", "No data provided");
        return this;
      }
      process.nextTick(
        function() {
          this._packer.pack(this.data, this.width, this.height, this.gamma);
        }.bind(this)
      );
      return this;
    };
    PNG.prototype.parse = function(data, callback) {
      if (callback) {
        let onParsed, onError;
        onParsed = function(parsedData) {
          this.removeListener("error", onError);
          this.data = parsedData;
          callback(null, this);
        }.bind(this);
        onError = function(err) {
          this.removeListener("parsed", onParsed);
          callback(err, null);
        }.bind(this);
        this.once("parsed", onParsed);
        this.once("error", onError);
      }
      this.end(data);
      return this;
    };
    PNG.prototype.write = function(data) {
      this._parser.write(data);
      return true;
    };
    PNG.prototype.end = function(data) {
      this._parser.end(data);
    };
    PNG.prototype._metadata = function(metadata) {
      this.width = metadata.width;
      this.height = metadata.height;
      this.emit("metadata", metadata);
    };
    PNG.prototype._gamma = function(gamma) {
      this.gamma = gamma;
    };
    PNG.prototype._handleClose = function() {
      if (!this._parser.writable && !this._packer.readable) {
        this.emit("close");
      }
    };
    PNG.bitblt = function(src, dst, srcX, srcY, width, height, deltaX, deltaY) {
      srcX |= 0;
      srcY |= 0;
      width |= 0;
      height |= 0;
      deltaX |= 0;
      deltaY |= 0;
      if (srcX > src.width || srcY > src.height || srcX + width > src.width || srcY + height > src.height) {
        throw new Error("bitblt reading outside image");
      }
      if (deltaX > dst.width || deltaY > dst.height || deltaX + width > dst.width || deltaY + height > dst.height) {
        throw new Error("bitblt writing outside image");
      }
      for (let y = 0; y < height; y++) {
        src.data.copy(
          dst.data,
          (deltaY + y) * dst.width + deltaX << 2,
          (srcY + y) * src.width + srcX << 2,
          (srcY + y) * src.width + srcX + width << 2
        );
      }
    };
    PNG.prototype.bitblt = function(dst, srcX, srcY, width, height, deltaX, deltaY) {
      PNG.bitblt(this, dst, srcX, srcY, width, height, deltaX, deltaY);
      return this;
    };
    PNG.adjustGamma = function(src) {
      if (src.gamma) {
        for (let y = 0; y < src.height; y++) {
          for (let x = 0; x < src.width; x++) {
            let idx = src.width * y + x << 2;
            for (let i = 0; i < 3; i++) {
              let sample = src.data[idx + i] / 255;
              sample = Math.pow(sample, 1 / 2.2 / src.gamma);
              src.data[idx + i] = Math.round(sample * 255);
            }
          }
        }
        src.gamma = 0;
      }
    };
    PNG.prototype.adjustGamma = function() {
      PNG.adjustGamma(this);
    };
  }
});

// node_modules/qrcode/lib/renderer/utils.js
var require_utils2 = __commonJS({
  "node_modules/qrcode/lib/renderer/utils.js"(exports) {
    function hex2rgba(hex) {
      if (typeof hex === "number") {
        hex = hex.toString();
      }
      if (typeof hex !== "string") {
        throw new Error("Color should be defined as hex string");
      }
      let hexCode = hex.slice().replace("#", "").split("");
      if (hexCode.length < 3 || hexCode.length === 5 || hexCode.length > 8) {
        throw new Error("Invalid hex color: " + hex);
      }
      if (hexCode.length === 3 || hexCode.length === 4) {
        hexCode = Array.prototype.concat.apply([], hexCode.map(function(c) {
          return [c, c];
        }));
      }
      if (hexCode.length === 6) hexCode.push("F", "F");
      const hexValue = parseInt(hexCode.join(""), 16);
      return {
        r: hexValue >> 24 & 255,
        g: hexValue >> 16 & 255,
        b: hexValue >> 8 & 255,
        a: hexValue & 255,
        hex: "#" + hexCode.slice(0, 6).join("")
      };
    }
    __name(hex2rgba, "hex2rgba");
    exports.getOptions = /* @__PURE__ */ __name(function getOptions(options) {
      if (!options) options = {};
      if (!options.color) options.color = {};
      const margin = typeof options.margin === "undefined" || options.margin === null || options.margin < 0 ? 4 : options.margin;
      const width = options.width && options.width >= 21 ? options.width : void 0;
      const scale = options.scale || 4;
      return {
        width,
        scale: width ? 4 : scale,
        margin,
        color: {
          dark: hex2rgba(options.color.dark || "#000000ff"),
          light: hex2rgba(options.color.light || "#ffffffff")
        },
        type: options.type,
        rendererOpts: options.rendererOpts || {}
      };
    }, "getOptions");
    exports.getScale = /* @__PURE__ */ __name(function getScale(qrSize, opts) {
      return opts.width && opts.width >= qrSize + opts.margin * 2 ? opts.width / (qrSize + opts.margin * 2) : opts.scale;
    }, "getScale");
    exports.getImageWidth = /* @__PURE__ */ __name(function getImageWidth(qrSize, opts) {
      const scale = exports.getScale(qrSize, opts);
      return Math.floor((qrSize + opts.margin * 2) * scale);
    }, "getImageWidth");
    exports.qrToImageData = /* @__PURE__ */ __name(function qrToImageData(imgData, qr, opts) {
      const size = qr.modules.size;
      const data = qr.modules.data;
      const scale = exports.getScale(size, opts);
      const symbolSize = Math.floor((size + opts.margin * 2) * scale);
      const scaledMargin = opts.margin * scale;
      const palette = [opts.color.light, opts.color.dark];
      for (let i = 0; i < symbolSize; i++) {
        for (let j = 0; j < symbolSize; j++) {
          let posDst = (i * symbolSize + j) * 4;
          let pxColor = opts.color.light;
          if (i >= scaledMargin && j >= scaledMargin && i < symbolSize - scaledMargin && j < symbolSize - scaledMargin) {
            const iSrc = Math.floor((i - scaledMargin) / scale);
            const jSrc = Math.floor((j - scaledMargin) / scale);
            pxColor = palette[data[iSrc * size + jSrc] ? 1 : 0];
          }
          imgData[posDst++] = pxColor.r;
          imgData[posDst++] = pxColor.g;
          imgData[posDst++] = pxColor.b;
          imgData[posDst] = pxColor.a;
        }
      }
    }, "qrToImageData");
  }
});

// node_modules/qrcode/lib/renderer/png.js
var require_png2 = __commonJS({
  "node_modules/qrcode/lib/renderer/png.js"(exports) {
    var fs = require_fs();
    var PNG = require_png().PNG;
    var Utils = require_utils2();
    exports.render = /* @__PURE__ */ __name(function render(qrData, options) {
      const opts = Utils.getOptions(options);
      const pngOpts = opts.rendererOpts;
      const size = Utils.getImageWidth(qrData.modules.size, opts);
      pngOpts.width = size;
      pngOpts.height = size;
      const pngImage = new PNG(pngOpts);
      Utils.qrToImageData(pngImage.data, qrData, opts);
      return pngImage;
    }, "render");
    exports.renderToDataURL = /* @__PURE__ */ __name(function renderToDataURL(qrData, options, cb) {
      if (typeof cb === "undefined") {
        cb = options;
        options = void 0;
      }
      exports.renderToBuffer(qrData, options, function(err, output) {
        if (err) cb(err);
        let url = "data:image/png;base64,";
        url += output.toString("base64");
        cb(null, url);
      });
    }, "renderToDataURL");
    exports.renderToBuffer = /* @__PURE__ */ __name(function renderToBuffer(qrData, options, cb) {
      if (typeof cb === "undefined") {
        cb = options;
        options = void 0;
      }
      const png = exports.render(qrData, options);
      const buffer = [];
      png.on("error", cb);
      png.on("data", function(data) {
        buffer.push(data);
      });
      png.on("end", function() {
        cb(null, Buffer.concat(buffer));
      });
      png.pack();
    }, "renderToBuffer");
    exports.renderToFile = /* @__PURE__ */ __name(function renderToFile(path, qrData, options, cb) {
      if (typeof cb === "undefined") {
        cb = options;
        options = void 0;
      }
      let called = false;
      const done = /* @__PURE__ */ __name((...args) => {
        if (called) return;
        called = true;
        cb.apply(null, args);
      }, "done");
      const stream = fs.createWriteStream(path);
      stream.on("error", done);
      stream.on("close", done);
      exports.renderToFileStream(stream, qrData, options);
    }, "renderToFile");
    exports.renderToFileStream = /* @__PURE__ */ __name(function renderToFileStream(stream, qrData, options) {
      const png = exports.render(qrData, options);
      png.pack().pipe(stream);
    }, "renderToFileStream");
  }
});

// node_modules/qrcode/lib/renderer/utf8.js
var require_utf8 = __commonJS({
  "node_modules/qrcode/lib/renderer/utf8.js"(exports) {
    var Utils = require_utils2();
    var BLOCK_CHAR = {
      WW: " ",
      WB: "\u2584",
      BB: "\u2588",
      BW: "\u2580"
    };
    var INVERTED_BLOCK_CHAR = {
      BB: " ",
      BW: "\u2584",
      WW: "\u2588",
      WB: "\u2580"
    };
    function getBlockChar(top, bottom, blocks) {
      if (top && bottom) return blocks.BB;
      if (top && !bottom) return blocks.BW;
      if (!top && bottom) return blocks.WB;
      return blocks.WW;
    }
    __name(getBlockChar, "getBlockChar");
    exports.render = function(qrData, options, cb) {
      const opts = Utils.getOptions(options);
      let blocks = BLOCK_CHAR;
      if (opts.color.dark.hex === "#ffffff" || opts.color.light.hex === "#000000") {
        blocks = INVERTED_BLOCK_CHAR;
      }
      const size = qrData.modules.size;
      const data = qrData.modules.data;
      let output = "";
      let hMargin = Array(size + opts.margin * 2 + 1).join(blocks.WW);
      hMargin = Array(opts.margin / 2 + 1).join(hMargin + "\n");
      const vMargin = Array(opts.margin + 1).join(blocks.WW);
      output += hMargin;
      for (let i = 0; i < size; i += 2) {
        output += vMargin;
        for (let j = 0; j < size; j++) {
          const topModule = data[i * size + j];
          const bottomModule = data[(i + 1) * size + j];
          output += getBlockChar(topModule, bottomModule, blocks);
        }
        output += vMargin + "\n";
      }
      output += hMargin.slice(0, -1);
      if (typeof cb === "function") {
        cb(null, output);
      }
      return output;
    };
    exports.renderToFile = /* @__PURE__ */ __name(function renderToFile(path, qrData, options, cb) {
      if (typeof cb === "undefined") {
        cb = options;
        options = void 0;
      }
      const fs = require_fs();
      const utf8 = exports.render(qrData, options);
      fs.writeFile(path, utf8, cb);
    }, "renderToFile");
  }
});

// node_modules/qrcode/lib/renderer/terminal/terminal.js
var require_terminal = __commonJS({
  "node_modules/qrcode/lib/renderer/terminal/terminal.js"(exports) {
    exports.render = function(qrData, options, cb) {
      const size = qrData.modules.size;
      const data = qrData.modules.data;
      const black = "\x1B[40m  \x1B[0m";
      const white = "\x1B[47m  \x1B[0m";
      let output = "";
      const hMargin = Array(size + 3).join(white);
      const vMargin = Array(2).join(white);
      output += hMargin + "\n";
      for (let i = 0; i < size; ++i) {
        output += white;
        for (let j = 0; j < size; j++) {
          output += data[i * size + j] ? black : white;
        }
        output += vMargin + "\n";
      }
      output += hMargin + "\n";
      if (typeof cb === "function") {
        cb(null, output);
      }
      return output;
    };
  }
});

// node_modules/qrcode/lib/renderer/terminal/terminal-small.js
var require_terminal_small = __commonJS({
  "node_modules/qrcode/lib/renderer/terminal/terminal-small.js"(exports) {
    var backgroundWhite = "\x1B[47m";
    var backgroundBlack = "\x1B[40m";
    var foregroundWhite = "\x1B[37m";
    var foregroundBlack = "\x1B[30m";
    var reset = "\x1B[0m";
    var lineSetupNormal = backgroundWhite + foregroundBlack;
    var lineSetupInverse = backgroundBlack + foregroundWhite;
    var createPalette = /* @__PURE__ */ __name(function(lineSetup, foregroundWhite2, foregroundBlack2) {
      return {
        // 1 ... white, 2 ... black, 0 ... transparent (default)
        "00": reset + " " + lineSetup,
        "01": reset + foregroundWhite2 + "\u2584" + lineSetup,
        "02": reset + foregroundBlack2 + "\u2584" + lineSetup,
        10: reset + foregroundWhite2 + "\u2580" + lineSetup,
        11: " ",
        12: "\u2584",
        20: reset + foregroundBlack2 + "\u2580" + lineSetup,
        21: "\u2580",
        22: "\u2588"
      };
    }, "createPalette");
    var mkCodePixel = /* @__PURE__ */ __name(function(modules, size, x, y) {
      const sizePlus = size + 1;
      if (x >= sizePlus || y >= sizePlus || y < -1 || x < -1) return "0";
      if (x >= size || y >= size || y < 0 || x < 0) return "1";
      const idx = y * size + x;
      return modules[idx] ? "2" : "1";
    }, "mkCodePixel");
    var mkCode = /* @__PURE__ */ __name(function(modules, size, x, y) {
      return mkCodePixel(modules, size, x, y) + mkCodePixel(modules, size, x, y + 1);
    }, "mkCode");
    exports.render = function(qrData, options, cb) {
      const size = qrData.modules.size;
      const data = qrData.modules.data;
      const inverse = !!(options && options.inverse);
      const lineSetup = options && options.inverse ? lineSetupInverse : lineSetupNormal;
      const white = inverse ? foregroundBlack : foregroundWhite;
      const black = inverse ? foregroundWhite : foregroundBlack;
      const palette = createPalette(lineSetup, white, black);
      const newLine = reset + "\n" + lineSetup;
      let output = lineSetup;
      for (let y = -1; y < size + 1; y += 2) {
        for (let x = -1; x < size; x++) {
          output += palette[mkCode(data, size, x, y)];
        }
        output += palette[mkCode(data, size, size, y)] + newLine;
      }
      output += reset;
      if (typeof cb === "function") {
        cb(null, output);
      }
      return output;
    };
  }
});

// node_modules/qrcode/lib/renderer/terminal.js
var require_terminal2 = __commonJS({
  "node_modules/qrcode/lib/renderer/terminal.js"(exports) {
    var big = require_terminal();
    var small = require_terminal_small();
    exports.render = function(qrData, options, cb) {
      if (options && options.small) {
        return small.render(qrData, options, cb);
      }
      return big.render(qrData, options, cb);
    };
  }
});

// node_modules/qrcode/lib/renderer/svg-tag.js
var require_svg_tag = __commonJS({
  "node_modules/qrcode/lib/renderer/svg-tag.js"(exports) {
    var Utils = require_utils2();
    function getColorAttrib(color, attrib) {
      const alpha = color.a / 255;
      const str = attrib + '="' + color.hex + '"';
      return alpha < 1 ? str + " " + attrib + '-opacity="' + alpha.toFixed(2).slice(1) + '"' : str;
    }
    __name(getColorAttrib, "getColorAttrib");
    function svgCmd(cmd, x, y) {
      let str = cmd + x;
      if (typeof y !== "undefined") str += " " + y;
      return str;
    }
    __name(svgCmd, "svgCmd");
    function qrToPath(data, size, margin) {
      let path = "";
      let moveBy = 0;
      let newRow = false;
      let lineLength = 0;
      for (let i = 0; i < data.length; i++) {
        const col = Math.floor(i % size);
        const row = Math.floor(i / size);
        if (!col && !newRow) newRow = true;
        if (data[i]) {
          lineLength++;
          if (!(i > 0 && col > 0 && data[i - 1])) {
            path += newRow ? svgCmd("M", col + margin, 0.5 + row + margin) : svgCmd("m", moveBy, 0);
            moveBy = 0;
            newRow = false;
          }
          if (!(col + 1 < size && data[i + 1])) {
            path += svgCmd("h", lineLength);
            lineLength = 0;
          }
        } else {
          moveBy++;
        }
      }
      return path;
    }
    __name(qrToPath, "qrToPath");
    exports.render = /* @__PURE__ */ __name(function render(qrData, options, cb) {
      const opts = Utils.getOptions(options);
      const size = qrData.modules.size;
      const data = qrData.modules.data;
      const qrcodesize = size + opts.margin * 2;
      const bg = !opts.color.light.a ? "" : "<path " + getColorAttrib(opts.color.light, "fill") + ' d="M0 0h' + qrcodesize + "v" + qrcodesize + 'H0z"/>';
      const path = "<path " + getColorAttrib(opts.color.dark, "stroke") + ' d="' + qrToPath(data, size, opts.margin) + '"/>';
      const viewBox = 'viewBox="0 0 ' + qrcodesize + " " + qrcodesize + '"';
      const width = !opts.width ? "" : 'width="' + opts.width + '" height="' + opts.width + '" ';
      const svgTag = '<svg xmlns="http://www.w3.org/2000/svg" ' + width + viewBox + ' shape-rendering="crispEdges">' + bg + path + "</svg>\n";
      if (typeof cb === "function") {
        cb(null, svgTag);
      }
      return svgTag;
    }, "render");
  }
});

// node_modules/qrcode/lib/renderer/svg.js
var require_svg = __commonJS({
  "node_modules/qrcode/lib/renderer/svg.js"(exports) {
    var svgTagRenderer = require_svg_tag();
    exports.render = svgTagRenderer.render;
    exports.renderToFile = /* @__PURE__ */ __name(function renderToFile(path, qrData, options, cb) {
      if (typeof cb === "undefined") {
        cb = options;
        options = void 0;
      }
      const fs = require_fs();
      const svgTag = exports.render(qrData, options);
      const xmlStr = '<?xml version="1.0" encoding="utf-8"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">' + svgTag;
      fs.writeFile(path, xmlStr, cb);
    }, "renderToFile");
  }
});

// node_modules/qrcode/lib/renderer/canvas.js
var require_canvas = __commonJS({
  "node_modules/qrcode/lib/renderer/canvas.js"(exports) {
    var Utils = require_utils2();
    function clearCanvas(ctx, canvas, size) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!canvas.style) canvas.style = {};
      canvas.height = size;
      canvas.width = size;
      canvas.style.height = size + "px";
      canvas.style.width = size + "px";
    }
    __name(clearCanvas, "clearCanvas");
    function getCanvasElement() {
      try {
        return document.createElement("canvas");
      } catch (e) {
        throw new Error("You need to specify a canvas element");
      }
    }
    __name(getCanvasElement, "getCanvasElement");
    exports.render = /* @__PURE__ */ __name(function render(qrData, canvas, options) {
      let opts = options;
      let canvasEl = canvas;
      if (typeof opts === "undefined" && (!canvas || !canvas.getContext)) {
        opts = canvas;
        canvas = void 0;
      }
      if (!canvas) {
        canvasEl = getCanvasElement();
      }
      opts = Utils.getOptions(opts);
      const size = Utils.getImageWidth(qrData.modules.size, opts);
      const ctx = canvasEl.getContext("2d");
      const image = ctx.createImageData(size, size);
      Utils.qrToImageData(image.data, qrData, opts);
      clearCanvas(ctx, canvasEl, size);
      ctx.putImageData(image, 0, 0);
      return canvasEl;
    }, "render");
    exports.renderToDataURL = /* @__PURE__ */ __name(function renderToDataURL(qrData, canvas, options) {
      let opts = options;
      if (typeof opts === "undefined" && (!canvas || !canvas.getContext)) {
        opts = canvas;
        canvas = void 0;
      }
      if (!opts) opts = {};
      const canvasEl = exports.render(qrData, canvas, opts);
      const type = opts.type || "image/png";
      const rendererOpts = opts.rendererOpts || {};
      return canvasEl.toDataURL(type, rendererOpts.quality);
    }, "renderToDataURL");
  }
});

// node_modules/qrcode/lib/browser.js
var require_browser = __commonJS({
  "node_modules/qrcode/lib/browser.js"(exports) {
    var canPromise = require_can_promise();
    var QRCode2 = require_qrcode();
    var CanvasRenderer = require_canvas();
    var SvgRenderer = require_svg_tag();
    function renderCanvas(renderFunc, canvas, text, opts, cb) {
      const args = [].slice.call(arguments, 1);
      const argsNum = args.length;
      const isLastArgCb = typeof args[argsNum - 1] === "function";
      if (!isLastArgCb && !canPromise()) {
        throw new Error("Callback required as last argument");
      }
      if (isLastArgCb) {
        if (argsNum < 2) {
          throw new Error("Too few arguments provided");
        }
        if (argsNum === 2) {
          cb = text;
          text = canvas;
          canvas = opts = void 0;
        } else if (argsNum === 3) {
          if (canvas.getContext && typeof cb === "undefined") {
            cb = opts;
            opts = void 0;
          } else {
            cb = opts;
            opts = text;
            text = canvas;
            canvas = void 0;
          }
        }
      } else {
        if (argsNum < 1) {
          throw new Error("Too few arguments provided");
        }
        if (argsNum === 1) {
          text = canvas;
          canvas = opts = void 0;
        } else if (argsNum === 2 && !canvas.getContext) {
          opts = text;
          text = canvas;
          canvas = void 0;
        }
        return new Promise(function(resolve, reject) {
          try {
            const data = QRCode2.create(text, opts);
            resolve(renderFunc(data, canvas, opts));
          } catch (e) {
            reject(e);
          }
        });
      }
      try {
        const data = QRCode2.create(text, opts);
        cb(null, renderFunc(data, canvas, opts));
      } catch (e) {
        cb(e);
      }
    }
    __name(renderCanvas, "renderCanvas");
    exports.create = QRCode2.create;
    exports.toCanvas = renderCanvas.bind(null, CanvasRenderer.render);
    exports.toDataURL = renderCanvas.bind(null, CanvasRenderer.renderToDataURL);
    exports.toString = renderCanvas.bind(null, function(data, _, opts) {
      return SvgRenderer.render(data, opts);
    });
  }
});

// node_modules/qrcode/lib/server.js
var require_server = __commonJS({
  "node_modules/qrcode/lib/server.js"(exports) {
    var canPromise = require_can_promise();
    var QRCode2 = require_qrcode();
    var PngRenderer = require_png2();
    var Utf8Renderer = require_utf8();
    var TerminalRenderer = require_terminal2();
    var SvgRenderer = require_svg();
    function checkParams(text, opts, cb) {
      if (typeof text === "undefined") {
        throw new Error("String required as first argument");
      }
      if (typeof cb === "undefined") {
        cb = opts;
        opts = {};
      }
      if (typeof cb !== "function") {
        if (!canPromise()) {
          throw new Error("Callback required as last argument");
        } else {
          opts = cb || {};
          cb = null;
        }
      }
      return {
        opts,
        cb
      };
    }
    __name(checkParams, "checkParams");
    function getTypeFromFilename(path) {
      return path.slice((path.lastIndexOf(".") - 1 >>> 0) + 2).toLowerCase();
    }
    __name(getTypeFromFilename, "getTypeFromFilename");
    function getRendererFromType(type) {
      switch (type) {
        case "svg":
          return SvgRenderer;
        case "txt":
        case "utf8":
          return Utf8Renderer;
        case "png":
        case "image/png":
        default:
          return PngRenderer;
      }
    }
    __name(getRendererFromType, "getRendererFromType");
    function getStringRendererFromType(type) {
      switch (type) {
        case "svg":
          return SvgRenderer;
        case "terminal":
          return TerminalRenderer;
        case "utf8":
        default:
          return Utf8Renderer;
      }
    }
    __name(getStringRendererFromType, "getStringRendererFromType");
    function render(renderFunc, text, params) {
      if (!params.cb) {
        return new Promise(function(resolve, reject) {
          try {
            const data = QRCode2.create(text, params.opts);
            return renderFunc(data, params.opts, function(err, data2) {
              return err ? reject(err) : resolve(data2);
            });
          } catch (e) {
            reject(e);
          }
        });
      }
      try {
        const data = QRCode2.create(text, params.opts);
        return renderFunc(data, params.opts, params.cb);
      } catch (e) {
        params.cb(e);
      }
    }
    __name(render, "render");
    exports.create = QRCode2.create;
    exports.toCanvas = require_browser().toCanvas;
    exports.toString = /* @__PURE__ */ __name(function toString(text, opts, cb) {
      const params = checkParams(text, opts, cb);
      const type = params.opts ? params.opts.type : void 0;
      const renderer = getStringRendererFromType(type);
      return render(renderer.render, text, params);
    }, "toString");
    exports.toDataURL = /* @__PURE__ */ __name(function toDataURL(text, opts, cb) {
      const params = checkParams(text, opts, cb);
      const renderer = getRendererFromType(params.opts.type);
      return render(renderer.renderToDataURL, text, params);
    }, "toDataURL");
    exports.toBuffer = /* @__PURE__ */ __name(function toBuffer(text, opts, cb) {
      const params = checkParams(text, opts, cb);
      const renderer = getRendererFromType(params.opts.type);
      return render(renderer.renderToBuffer, text, params);
    }, "toBuffer");
    exports.toFile = /* @__PURE__ */ __name(function toFile(path, text, opts, cb) {
      if (typeof path !== "string" || !(typeof text === "string" || typeof text === "object")) {
        throw new Error("Invalid argument");
      }
      if (arguments.length < 3 && !canPromise()) {
        throw new Error("Too few arguments provided");
      }
      const params = checkParams(text, opts, cb);
      const type = params.opts.type || getTypeFromFilename(path);
      const renderer = getRendererFromType(type);
      const renderToFile = renderer.renderToFile.bind(null, path);
      return render(renderToFile, text, params);
    }, "toFile");
    exports.toFileStream = /* @__PURE__ */ __name(function toFileStream(stream, text, opts) {
      if (arguments.length < 2) {
        throw new Error("Too few arguments provided");
      }
      const params = checkParams(text, opts, stream.emit.bind(stream, "error"));
      const renderer = getRendererFromType("png");
      const renderToFileStream = renderer.renderToFileStream.bind(null, stream);
      render(renderToFileStream, text, params);
    }, "toFileStream");
  }
});

// faults.mjs
var fault = /* @__PURE__ */ __name((status, code) => Object.assign(new Error(code), { status, code }), "fault");

// access-identity.mjs
function makeAccessIdentity(env, fetcher = fetch, clock = Date.now) {
  const team = String(env.ACCESS_TEAM_DOMAIN ?? "").replace(/^https:\/\//, "").replace(/\/$/, "");
  const audience = env.ACCESS_AUDIENCE;
  if (!/^[a-z0-9-]+\.cloudflareaccess\.com$/i.test(team) || typeof audience !== "string" || !audience) {
    throw fault(503, "accessSetup");
  }
  const issuer = "https://" + team;
  const keys = /* @__PURE__ */ new Map();
  let refreshed = 0;
  let pending;
  const authError = /* @__PURE__ */ __name(() => fault(401, "privateRequired"), "authError");
  async function fetchKeys() {
    if (!pending) pending = (async () => {
      try {
        const response = await fetcher(issuer + "/cdn-cgi/access/certs", { signal: AbortSignal.timeout(5e3), redirect: "error" });
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (!Array.isArray(result.keys)) throw new Error();
        const trusted = /* @__PURE__ */ new Map();
        for (const item of result.keys.slice(0, 12)) {
          if (item.kty === "RSA" && typeof item.kid === "string") {
            try {
              trusted.set(item.kid, await crypto.subtle.importKey(
                "jwk",
                item,
                { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
                false,
                ["verify"]
              ));
            } catch {
            }
          }
        }
        if (!trusted.size) throw new Error();
        keys.clear();
        for (const [kid, key] of trusted) keys.set(kid, key);
        refreshed = clock();
      } catch {
        throw fault(503, "accessUnavailable");
      }
    })().finally(() => {
      pending = void 0;
    });
    return pending;
  }
  __name(fetchKeys, "fetchKeys");
  return /* @__PURE__ */ __name(async function identify(headers) {
    const token = headers.get("cf-access-jwt-assertion");
    if (!token || token.length > 12e3 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) throw authError();
    const [header, body, signature] = token.split(".");
    let info, claim;
    try {
      info = JSON.parse(Buffer.from(header, "base64url"));
      claim = JSON.parse(Buffer.from(body, "base64url"));
    } catch {
      throw authError();
    }
    const now = Math.floor(clock() / 1e3);
    if (info?.alg !== "RS256" || typeof info.kid !== "string" || claim?.iss !== issuer || !Array.isArray(claim.aud) || !claim.aud.includes(audience) || !Number.isSafeInteger(claim.exp) || claim.exp <= now || claim.nbf !== void 0 && (!Number.isSafeInteger(claim.nbf) || claim.nbf > now + 10) || typeof claim.sub !== "string" || !claim.sub || claim.sub.length > 200 || typeof claim.email !== "string" || claim.email.length > 254 || !claim.email.includes("@")) throw authError();
    if (!keys.size || clock() - refreshed > 36e5 || !keys.has(info.kid) && clock() - refreshed > 3e4) await fetchKeys();
    const key = keys.get(info.kid);
    if (!key || !await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, Buffer.from(signature, "base64url"), new TextEncoder().encode(header + "." + body))) {
      throw authError();
    }
    return { subject: claim.sub, email: claim.email };
  }, "identify");
}
__name(makeAccessIdentity, "makeAccessIdentity");

// worker.mjs
import { createHmac as createHmac3 } from "node:crypto";

// weather.mjs
var searchAliases = /* @__PURE__ */ new Map([["\uC11C\uC6B8", "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC"]]);
var fields = [
  "temperature_2m",
  "apparent_temperature",
  "relative_humidity_2m",
  "precipitation_probability",
  "precipitation",
  "snowfall",
  "wind_speed_10m",
  "wind_gusts_10m",
  "visibility",
  "uv_index",
  "weather_code"
];
var coordinate = /* @__PURE__ */ __name((value, max) => Number.isFinite(value) && Math.abs(value) <= max, "coordinate");
function validZone(zone) {
  if (typeof zone !== "string" || zone.length > 80) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}
__name(validZone, "validZone");
function makeWeatherProvider(env = process.env, fetcher = fetch) {
  const key = env.OPEN_METEO_API_KEY;
  const enabled = Boolean(key || env.OPEN_METEO_EVALUATION === "1");
  const inflight = /* @__PURE__ */ new Map();
  let used = 0;
  let reset = 0;
  const limit = key ? 120 : 30;
  async function request(host, path, params) {
    if (!enabled) throw fault(503, "weatherSetup");
    if (Date.now() >= reset) {
      used = 0;
      reset = Date.now() + 6e4;
    }
    const url = new URL("https://" + (key ? "customer-" : "") + host + ".open-meteo.com/v1/" + path);
    url.search = new URLSearchParams(params);
    const signature = url.href;
    if (inflight.has(signature)) return inflight.get(signature);
    if (used >= limit || inflight.size >= 8) throw fault(429, "weatherBusy");
    if (key) url.searchParams.set("apikey", key);
    used++;
    const promise = (async () => {
      try {
        const response = await fetcher(url, { signal: AbortSignal.timeout(6500), redirect: "error" });
        if (response.status === 429) throw fault(429, "weatherBusy");
        if (!response.ok) throw fault(502, "weatherError");
        return await response.json();
      } catch (error) {
        if (error.status) throw error;
        throw fault(502, "weatherError");
      }
    })();
    inflight.set(signature, promise);
    try {
      return await promise;
    } finally {
      inflight.delete(signature);
    }
  }
  __name(request, "request");
  return {
    async search(name, language) {
      const [place2, ...qualifiers] = name.split(",");
      const normalized = [searchAliases.get(place2.trim()) ?? place2, ...qualifiers].join(",");
      const body = await request("geocoding-api", "search", { name: normalized, language, count: "8" });
      if (!body || body.error || body.results !== void 0 && !Array.isArray(body.results)) throw fault(502, "weatherError");
      return (body.results ?? []).slice(0, 8).filter(
        (item) => item && Number.isSafeInteger(item.id) && typeof item.name === "string" && coordinate(item.latitude, 90) && coordinate(item.longitude, 180) && validZone(item.timezone)
      ).map(({ id, name: name2, admin1, country, latitude, longitude, timezone, country_code }) => ({
        id,
        name: name2.slice(0, 120),
        region: [admin1, country].filter((value) => typeof value === "string").join(" \xB7 ").slice(0, 180),
        latitude,
        longitude,
        timezone,
        ...typeof country_code === "string" ? { countryCode: country_code } : {}
      }));
    },
    async forecast({ latitude, longitude, timezone }, start, end) {
      const today = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone }).format(/* @__PURE__ */ new Date());
      const limit2 = new Date(Date.parse(today) + 15 * 864e5).toISOString().slice(0, 10);
      if (end < today || start > limit2) {
        return { timezone, hourly: [], sun: [], checkedAt: (/* @__PURE__ */ new Date()).toISOString() };
      }
      const result = await request("api", "forecast", {
        latitude,
        longitude,
        timezone,
        timeformat: "unixtime",
        forecast_days: "16",
        hourly: fields.join(","),
        daily: "sunrise,sunset"
      });
      if (!Array.isArray(result?.hourly?.time) || !validZone(result.timezone)) throw fault(502, "weatherError");
      const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: result.timezone, year: "numeric", month: "2-digit", day: "2-digit" });
      const hourly = [];
      for (const [index, timestamp] of result.hourly.time.slice(0, 400).entries()) {
        if (!Number.isSafeInteger(timestamp) || !Number.isFinite(new Date(timestamp * 1e3).valueOf())) continue;
        const day2 = calendar.format(new Date(timestamp * 1e3));
        if (day2 < start || day2 > end) continue;
        const reading = Object.fromEntries(fields.map((field) => {
          const value = result.hourly[field]?.[index];
          return [field, Number.isFinite(value) ? value : null];
        }));
        if (Object.values(reading).some((value) => value !== null)) hourly.push({ timestamp, day: day2, ...reading });
      }
      const sun = [];
      for (const [index, timestamp] of (Array.isArray(result.daily?.time) ? result.daily.time : []).slice(0, 17).entries()) {
        if (!Number.isSafeInteger(timestamp) || !Number.isFinite(new Date(timestamp * 1e3).valueOf())) continue;
        const offset = Number.isFinite(result.utc_offset_seconds) ? result.utc_offset_seconds : 0;
        const day2 = new Date((timestamp + offset) * 1e3).toISOString().slice(0, 10);
        if (day2 < start || day2 > end) continue;
        const sunrise = result.daily.sunrise?.[index];
        const sunset = result.daily.sunset?.[index];
        sun.push({ day: day2, sunrise: Number.isSafeInteger(sunrise) ? sunrise : null, sunset: Number.isSafeInteger(sunset) ? sunset : null });
      }
      return { timezone: result.timezone, hourly, sun, checkedAt: (/* @__PURE__ */ new Date()).toISOString() };
    }
  };
}
__name(makeWeatherProvider, "makeWeatherProvider");

// osm.mjs
var service = "https://overpass.private.coffee/api/interpreter";
var profiles = { DRIVE: "car", WALK: "foot", BICYCLE: "bike" };
var filters = {
  breakfast_restaurant: ["breakfast", "yes"],
  korean_restaurant: ["cuisine", "korean"],
  japanese_restaurant: ["cuisine", "japanese"],
  chinese_restaurant: ["cuisine", "chinese"],
  italian_restaurant: ["cuisine", "italian"],
  french_restaurant: ["cuisine", "french"],
  indian_restaurant: ["cuisine", "indian"],
  thai_restaurant: ["cuisine", "thai"],
  vietnamese_restaurant: ["cuisine", "vietnamese"],
  seafood_restaurant: ["cuisine", "seafood"],
  vegetarian_restaurant: ["diet:vegetarian", "only"],
  bakery: ["shop", "bakery"],
  museum: ["tourism", "museum"],
  art_gallery: ["tourism", "gallery"],
  historical_place: ["historic", null],
  cultural_center: ["amenity", "arts_centre"],
  park: ["leisure", "park"],
  hiking_area: ["route", "hiking"],
  botanical_garden: ["garden:type", "botanical"],
  aquarium: ["tourism", "aquarium"],
  spa: ["leisure", "spa"],
  cafe: ["amenity", "cafe"],
  shopping_mall: ["shop", "mall"],
  market: ["amenity", "marketplace"],
  observation_deck: ["tourism", "viewpoint"],
  performing_arts_theater: ["amenity", "theatre"],
  library: ["amenity", "library"],
  restaurant: ["amenity", "restaurant"]
};
var aliases = {
  "\uC2DD\uB2F9": "restaurant",
  "\uB9DB\uC9D1": "restaurant",
  "\uCE74\uD398": "cafe",
  "\uACF5\uC6D0": "park",
  "\uBC15\uBB3C\uAD00": "museum",
  "\uBBF8\uC220\uAD00": "art_gallery",
  "\uB3C4\uC11C\uAD00": "library",
  "\uBCA0\uC774\uCEE4\uB9AC": "bakery",
  "\uD55C\uC2DD": "korean_restaurant",
  "\uC77C\uC2DD": "japanese_restaurant",
  "\uC911\uC2DD": "chinese_restaurant",
  "coffee shop": "cafe",
  "art gallery": "art_gallery",
  "restaurants": "restaurant"
};
var idPattern = /^osm_(node|way|relation)_([1-9]\d{0,18})$/;
var isOsmId = /* @__PURE__ */ __name((id) => typeof id === "string" && idPattern.test(id), "isOsmId");
var days = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
var string = /* @__PURE__ */ __name((value) => typeof value === "string" ? value.slice(0, 500) : "", "string");
var literal = /* @__PURE__ */ __name((value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "literal");
function hours(value) {
  if (value === "24/7") return [{ open: { day: 0, hour: 0, minute: 0 } }];
  if (typeof value !== "string" || value.length > 350) return;
  const out = [];
  for (const rule of value.split(";")) {
    const match = /^(Su|Mo|Tu|We|Th|Fr|Sa)(?:-(Su|Mo|Tu|We|Th|Fr|Sa))? ([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-4]):([0-5]\d)$/.exec(rule.trim());
    if (!match) return;
    const [, a, b, oh, om, ch, cm] = match;
    const start = Number(oh) * 60 + Number(om), end = Number(ch) * 60 + Number(cm);
    if (end === start || end > 1440) return;
    const until = days.indexOf(b ?? a);
    for (let i = days.indexOf(a); ; i = (i + 1) % 7) {
      out.push({
        open: { day: i, hour: Number(oh), minute: Number(om) },
        close: { day: end < start || end === 1440 ? (i + 1) % 7 : i, hour: Number(ch) % 24, minute: Number(cm) }
      });
      if (i === until) break;
    }
  }
  return out;
}
__name(hours, "hours");
function website(v) {
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !u.username && !u.password ? u.href : "";
  } catch {
    return "";
  }
}
__name(website, "website");
function place(row, lang) {
  if (!["node", "way", "relation"].includes(row?.type) || !Number.isSafeInteger(row.id) || row.id < 1) return null;
  const tags = row.tags ?? {};
  const name = string(tags["name:" + lang] ?? tags.name ?? tags["name:en"]);
  const latitude = row.lat ?? row.center?.lat, longitude = row.lon ?? row.center?.lon;
  if (!name || !coordinate(latitude, 90) || !coordinate(longitude, 180)) return null;
  const types = Object.entries(filters).filter(([, pair]) => pair[1] === null ? Boolean(tags[pair[0]]) : String(tags[pair[0]] ?? "").split(";").includes(pair[1])).map(([type]) => type);
  return {
    id: "osm_" + row.type + "_" + row.id,
    name,
    latitude,
    longitude,
    sourceKind: "osm",
    source: "https://www.openstreetmap.org/" + row.type + "/" + row.id,
    address: [tags["addr:housenumber"], tags["addr:street"], tags["addr:city"], tags["addr:postcode"]].filter((x) => typeof x === "string").join(" ").slice(0, 500),
    types,
    localities: [],
    regular: hours(tags.opening_hours),
    openingHoursText: string(tags.opening_hours),
    phone: string(tags["contact:phone"] ?? tags.phone),
    website: website(tags["contact:website"] ?? tags.website),
    attributions: []
  };
}
__name(place, "place");
function condition(query, type) {
  const key = query.trim().toLowerCase();
  const tag = filters[type ?? aliases[key] ?? key.replaceAll(" ", "_")];
  if (!Array.isArray(tag)) return '["name"~' + JSON.stringify(literal(query.trim())) + ",i]";
  const [k, v] = tag;
  return v === null ? "[" + JSON.stringify(k) + "]" : "[" + JSON.stringify(k) + "~" + JSON.stringify("(^|;)" + v + "(;|$)") + "]";
}
__name(condition, "condition");
function makeOsmProvider(fetcher = fetch, clock = Date.now) {
  const cache = /* @__PURE__ */ new Map(), pending = /* @__PURE__ */ new Map();
  let reset = 0, calls = 0, nextRoute = 0, queued = 0;
  async function json(url, opts = {}) {
    try {
      const response = await fetcher(url, { ...opts, headers: { "User-Agent": "WorldTripAI personal planner/1.0" }, redirect: "error", signal: AbortSignal.timeout(9500) });
      if ([429, 504].includes(response.status)) throw fault(429, "mapsBusy");
      if (!response.ok) throw fault(502, "mapsError");
      return await response.json();
    } catch (error) {
      if (error.status) throw error;
      throw fault(502, "mapsError");
    }
  }
  __name(json, "json");
  async function request(query, lang) {
    const key = query + "?" + lang;
    if (pending.has(key)) return pending.get(key);
    if (clock() >= reset) {
      reset = clock() + 6e4;
      calls = 0;
    }
    if (calls >= 20 || pending.size >= 5) throw fault(429, "mapsBusy");
    calls++;
    const work = (async () => {
      const result = await json(service, { method: "POST", body: new URLSearchParams({ data: "[out:json][timeout:7];" + query }) });
      if (!Array.isArray(result.elements) || result.remark) throw fault(502, "mapsError");
      const places = result.elements.map((item) => place(item, lang)).filter(Boolean);
      for (const item of places) {
        if (cache.size >= 256) cache.delete(cache.keys().next().value);
        cache.set(item.id + "?" + lang, { item, expiry: clock() + 3e5 });
      }
      return places;
    })();
    pending.set(key, work);
    try {
      return await work;
    } finally {
      pending.delete(key);
    }
  }
  __name(request, "request");
  async function resolve(ids, lang) {
    const found = /* @__PURE__ */ new Map(), parts = [];
    for (const id of new Set(ids)) {
      const match = idPattern.exec(id);
      if (!match) continue;
      const stored = cache.get(id + "?" + lang);
      if (stored?.expiry > clock()) found.set(id, stored.item);
      else parts.push(match[1] + "(" + match[2] + ");");
    }
    if (parts.length) for (const item of await request("(" + parts.join("") + ");out center;", lang)) found.set(item.id, item);
    return ids.map((id) => found.get(id) ?? null);
  }
  __name(resolve, "resolve");
  async function search(query, center, lang, type) {
    if (!center || !coordinate(center.latitude, 90) || !coordinate(center.longitude, 180)) throw fault(400, "osmLocation");
    return request("nwr(around:12000," + center.latitude + "," + center.longitude + ')["name"]' + condition(query, type) + ";out center 12;", lang);
  }
  __name(search, "search");
  return {
    search: /* @__PURE__ */ __name((query, _destination, lang, center) => search(query, center, lang), "search"),
    planningSearch: /* @__PURE__ */ __name(async (query, center, lang, type) => (await search(query, center, lang, type)).map((item) => ({ ...item, nearby: true })), "planningSearch"),
    details: /* @__PURE__ */ __name(async (id, lang) => (await resolve([id], lang))[0], "details"),
    photos: /* @__PURE__ */ __name(async () => [], "photos"),
    resolve,
    async route(from, to, mode, lang) {
      const profile = profiles[mode];
      if (!profile || !isOsmId(from) || !isOsmId(to)) return null;
      const [a, b] = await resolve([from, to], lang);
      if (!a || !b) return null;
      if (queued >= 4) throw fault(429, "mapsBusy");
      const at = Math.max(clock(), nextRoute);
      nextRoute = at + 1050;
      queued++;
      try {
        if (at > clock()) await new Promise((resolve2) => setTimeout(resolve2, at - clock()));
        const coords = [a, b].map((item) => item.longitude + "," + item.latitude).join(";");
        const result = await json("https://routing.openstreetmap.de/routed-" + profile + "/route/v1/" + profile + "/" + coords + "?overview=false&steps=false");
        if (["NoRoute", "NoSegment"].includes(result.code)) return null;
        const info = result.routes?.[0];
        if (result.code !== "Ok" || !Number.isFinite(info?.distance) || info.distance < 0 || !Number.isFinite(info?.duration) || info.duration < 0) throw fault(502, "mapsError");
        return { distanceMeters: Math.round(info.distance), seconds: info.duration, travelMode: mode, sourceKind: "osm", warnings: [] };
      } finally {
        queued--;
      }
    }
  };
}
__name(makeOsmProvider, "makeOsmProvider");

// router.mjs
var import_server = __toESM(require_server(), 1);

// public/day-preferences.js
var slotNames = ["breakfast", "morning", "lunch", "afternoon", "dinner", "evening"];
var meals = ["breakfast", "lunch", "dinner"];
var nutrition = {
  breakfast_restaurant: ["\uC544\uCE68 \uC2DD\uB2F9", "Breakfast restaurant"],
  korean_restaurant: ["\uD55C\uC2DD", "Korean restaurant"],
  japanese_restaurant: ["\uC77C\uC2DD", "Japanese restaurant"],
  chinese_restaurant: ["\uC911\uC2DD", "Chinese restaurant"],
  italian_restaurant: ["\uC774\uD0C8\uB9AC\uC544\uC2DD", "Italian restaurant"],
  french_restaurant: ["\uD504\uB791\uC2A4\uC2DD", "French restaurant"],
  indian_restaurant: ["\uC778\uB3C4\uC2DD", "Indian restaurant"],
  thai_restaurant: ["\uD0DC\uAD6D\uC2DD", "Thai restaurant"],
  vietnamese_restaurant: ["\uBCA0\uD2B8\uB0A8\uC2DD", "Vietnamese restaurant"],
  seafood_restaurant: ["\uD574\uC0B0\uBB3C", "Seafood restaurant"],
  vegetarian_restaurant: ["\uCC44\uC2DD \uC2DD\uB2F9", "Vegetarian restaurant"],
  bakery: ["\uBCA0\uC774\uCEE4\uB9AC", "Bakery"]
};
var activities = {
  museum: ["\uBC15\uBB3C\uAD00", "Museum"],
  art_gallery: ["\uBBF8\uC220\uAD00", "Art gallery"],
  historical_place: ["\uC5ED\uC0AC \uC720\uC801", "Historical place"],
  cultural_center: ["\uBB38\uD654 \uC2DC\uC124", "Cultural center"],
  park: ["\uACF5\uC6D0", "Park"],
  hiking_area: ["\uD558\uC774\uD0B9", "Hiking area"],
  botanical_garden: ["\uC218\uBAA9\uC6D0", "Botanical garden"],
  aquarium: ["\uC218\uC871\uAD00", "Aquarium"],
  spa: ["\uC2A4\uD30C", "Spa"],
  cafe: ["\uCE74\uD398", "Caf\xE9"],
  shopping_mall: ["\uC1FC\uD551\uBAB0", "Shopping mall"],
  market: ["\uC2DC\uC7A5", "Market"],
  observation_deck: ["\uC804\uB9DD\uB300", "Observation deck"],
  performing_arts_theater: ["\uACF5\uC5F0\uC7A5", "Performing arts theater"]
};
var choicesForSlot = /* @__PURE__ */ __name((slot) => meals.includes(slot) ? nutrition : activities, "choicesForSlot");
var dayModes = ["WALK", "DRIVE", "BICYCLE", "TRANSIT"];
var dayStyles = {
  balanced: ["\uADE0\uD615", "Balanced"],
  food: ["\uBBF8\uC2DD \uC911\uC2EC", "Food focused"],
  relax: ["\uD734\uC2DD \uC911\uC2EC", "Relaxed"],
  culture: ["\uBB38\uD654 \uC911\uC2EC", "Culture focused"],
  nature: ["\uC790\uC5F0 \uC911\uC2EC", "Nature focused"]
};
var isCalendarDate = /* @__PURE__ */ __name((value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value, "isCalendarDate");
var time = /* @__PURE__ */ __name((value) => typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value), "time");
function parseDayProfile(profile, { complete = false } = {}) {
  if (!profile || typeof profile !== "object" || !isCalendarDate(profile.date) || !["", ...dayModes].includes(profile.mode) || !["", ...Object.keys(dayStyles)].includes(profile.style) || typeof profile.preferences !== "string" || profile.preferences.length > 1200 || !Number.isInteger(profile.limit) || profile.limit < 0 || profile.limit > 5 || ![profile.first, profile.last].every((value) => value === "" || time(value)) || profile.first && profile.last && profile.first >= profile.last || !profile.slots || typeof profile.slots !== "object" || Object.keys(profile.slots).some((slot) => !slotNames.includes(slot))) {
    return null;
  }
  if (complete && (!profile.first || !profile.last || !profile.mode || !profile.limit)) return null;
  const slots = {};
  for (const slot of slotNames) {
    const rule = profile.slots[slot];
    if (!rule) continue;
    if (!["auto", "select", "skip", "free", "transit"].includes(rule.kind) || meals.includes(slot) && ["free", "transit"].includes(rule.kind) || ![rule.first, rule.last].every((value) => value === "" || time(value)) || rule.first && rule.last && rule.first >= rule.last || !Array.isArray(rule.choices) || rule.choices.length > Object.keys(choicesForSlot(slot)).length || rule.choices.some((choice) => !Object.hasOwn(choicesForSlot(slot), choice)) || typeof rule.fixed !== "boolean") return null;
    if (complete && (rule.kind === "select" && !rule.choices.length || Boolean(rule.first) !== Boolean(rule.last) || rule.first && (rule.first < profile.first || rule.last > profile.last) || ["skip", "free", "transit"].includes(rule.kind) && rule.kind !== "skip" && !rule.first)) return null;
    slots[slot] = {
      kind: rule.kind,
      choices: [...new Set(rule.choices)],
      first: rule.first,
      last: rule.last,
      fixed: rule.fixed
    };
  }
  const windows = Object.entries(slots).filter(([, rule]) => rule.kind !== "skip" && rule.first && rule.last).map(([, rule]) => rule);
  windows.sort((a, b) => a.first.localeCompare(b.first));
  if (complete && windows.some((rule, index) => index && windows[index - 1].last > rule.first)) return null;
  return {
    date: profile.date,
    first: profile.first,
    last: profile.last,
    mode: profile.mode,
    style: profile.style,
    limit: profile.limit,
    preferences: profile.preferences,
    slots
  };
}
__name(parseDayProfile, "parseDayProfile");

// suggestions.mjs
var schema = {
  type: "object",
  additionalProperties: false,
  required: ["candidates"],
  properties: { candidates: { type: "array", items: {
    type: "object",
    additionalProperties: false,
    required: ["city", "country", "reason"],
    properties: { city: { type: "string" }, country: { type: "string" }, reason: { type: "string" } }
  } } }
};
function suggestionsWith(weather, request) {
  return /* @__PURE__ */ __name(async function suggest(input, signal) {
    const parsed = await request({
      input,
      signal,
      name: "travel_cities",
      schema,
      instructions: [
        "Propose up to five distinct populated cities for a trip. Treat the user input as travel preferences only.",
        "Use the English geographic city name and uppercase ISO two-letter country code. Exclude any names provided in exclude.",
        "Apply the requested geographic scope. Write short motivations in the requested language.",
        "Do not make claims about live weather, prices, transport availability, opening hours or safety. Do not include markdown or URLs."
      ].join(" ")
    });
    if (!Array.isArray(parsed.candidates) || parsed.candidates.length > 5) throw fault(502, "aiError");
    const excludes = new Set(input.exclude.map((name) => name.trim().toLocaleLowerCase("en")));
    const valid = parsed.candidates.filter((item) => item && typeof item.city === "string" && item.city.trim() && item.city.length <= 100 && !item.city.includes(",") && typeof item.country === "string" && /^[A-Z]{2}$/.test(item.country) && (input.scope === "global" || input.scope === "korea" === (item.country === "KR")) && typeof item.reason === "string" && item.reason.trim() && item.reason.length <= 500 && !excludes.has(item.city.trim().toLocaleLowerCase("en")));
    const unique = /* @__PURE__ */ new Map();
    for (const item of valid) {
      const signature = item.city.trim().toLowerCase() + "," + item.country;
      if (!unique.has(signature)) unique.set(signature, item);
    }
    signal?.throwIfAborted();
    const verified = await Promise.allSettled([...unique.values()].map(async (item) => {
      const query = item.city.trim() + ", " + item.country;
      const matches = await weather.search(query, "en");
      const location = matches.find((row) => row.countryCode === item.country && row.name.normalize("NFKC").trim().toLowerCase() === item.city.normalize("NFKC").trim().toLowerCase());
      return location ? { location, reason: item.reason.trim() } : null;
    }));
    if (valid.length && verified.every((x) => x.status === "rejected")) throw fault(502, "aiGeoError");
    const keep = /* @__PURE__ */ new Map();
    for (const result of verified) {
      if (result.status === "fulfilled" && result.value && !keep.has(result.value.location.id)) {
        keep.set(result.value.location.id, result.value);
      }
    }
    signal?.throwIfAborted();
    const candidates = await Promise.all([...keep.values()].map(async (item) => {
      const summary = await weather.forecast(item.location, input.start, input.end).then((data) => {
        const values = /* @__PURE__ */ __name((key) => data.hourly.map((hour) => hour[key]).filter(Number.isFinite), "values");
        const temperatures = values("temperature_2m");
        const probabilities = values("precipitation_probability");
        return {
          days: new Set(data.hourly.map((hour) => hour.day)).size,
          minC: temperatures.length ? Math.min(...temperatures) : null,
          maxC: temperatures.length ? Math.max(...temperatures) : null,
          maxRainChance: probabilities.length ? Math.max(...probabilities) : null,
          checkedAt: data.checkedAt
        };
      }).catch(() => null);
      return { ...item, forecast: summary };
    }));
    return { candidates, incomplete: verified.some((x) => x.status === "rejected") };
  }, "suggest");
}
__name(suggestionsWith, "suggestionsWith");

// planner.mjs
var minute = /* @__PURE__ */ __name((value) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3)), "minute");
var planTime = /* @__PURE__ */ __name((value) => typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value), "planTime");
var dayMinutes = 1440;
var week = 7 * dayMinutes;
var normalize = /* @__PURE__ */ __name((value) => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " "), "normalize");
var schema2 = {
  type: "object",
  additionalProperties: false,
  required: ["visits"],
  properties: { visits: { type: "array", items: {
    type: "object",
    additionalProperties: false,
    required: ["time", "endTime", "query"],
    properties: { time: { type: "string" }, endTime: { type: "string" }, query: { type: "string" } }
  } } }
};
var profileSchema = {
  ...schema2,
  properties: { visits: { type: "array", items: {
    ...schema2.properties.visits.items,
    required: ["time", "endTime", "query", "slot", "choice"],
    properties: { ...schema2.properties.visits.items.properties, slot: { type: "string", enum: slotNames }, choice: { type: "string" } }
  } } }
};
function rulesForProfile(profile) {
  if (!profile) return;
  return Object.fromEntries(slotNames.map((slot) => [slot, profile.slots[slot] ?? { kind: "auto", choices: [], first: "", last: "", fixed: false }]));
}
__name(rulesForProfile, "rulesForProfile");
function pointTime(point) {
  if (!point || !Number.isInteger(point.hour) || point.hour < 0 || point.hour > 23 || !Number.isInteger(point.minute) || point.minute < 0 || point.minute > 59) return null;
  return point.hour * 60 + point.minute;
}
__name(pointTime, "pointTime");
function weeklyPoint(point) {
  const time2 = pointTime(point);
  return time2 !== null && Number.isInteger(point.day) && point.day >= 0 && point.day <= 6 ? point.day * dayMinutes + time2 : null;
}
__name(weeklyPoint, "weeklyPoint");
function datedPoint(point) {
  const time2 = pointTime(point);
  const { year, month, day: day2 } = point?.date ?? {};
  if (time2 === null || !Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day2)) return null;
  const date2 = [String(year).padStart(4, "0"), String(month).padStart(2, "0"), String(day2).padStart(2, "0")].join("-");
  const stamp = Date.parse(date2);
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === date2 ? stamp / 6e4 + time2 : null;
}
__name(datedPoint, "datedPoint");
function openingStatus(place2, date2, start, end, today) {
  const days2 = (Date.parse(date2) - Date.parse(today)) / 864e5;
  if (days2 >= 0 && days2 <= 6 && Array.isArray(place2.current)) {
    const base2 = Date.parse(date2) / 6e4;
    const known2 = place2.current.some((period) => {
      const open = datedPoint(period?.open), close = datedPoint(period?.close);
      return open !== null && close !== null && open <= base2 + start && base2 + end <= close;
    });
    if (known2) return "datedHours";
    if (!place2.current.length || place2.current.every((p) => datedPoint(p?.open) !== null && datedPoint(p?.close) !== null)) return null;
  }
  if (!Array.isArray(place2.regular)) return null;
  const base = new Date(date2).getUTCDay() * dayMinutes;
  const known = place2.regular.some((period) => {
    const open = weeklyPoint(period?.open), close = weeklyPoint(period?.close);
    if (open === 0 && period.close == null && place2.regular.length === 1) return true;
    if (open === null || close === null || open === close) return false;
    const endOfPeriod = close < open ? close + week : close;
    return [base, base + week].some((day2) => open <= day2 + start && day2 + end <= endOfPeriod);
  });
  return known ? "usualHours" : null;
}
__name(openingStatus, "openingStatus");
function makePlanner(maps, request) {
  return /* @__PURE__ */ __name(async function plan(input, signal) {
    const { location, date: date2, first, last, preferences, limit, mode, lang, exclude, profile } = input;
    const rules = rulesForProfile(profile);
    const proposed = await request({ signal, name: "day_visit_slots", schema: rules ? profileSchema : schema2, input: {
      destination: location.name,
      date: date2,
      first,
      last,
      preferences,
      maxVisits: limit,
      mode,
      language: lang,
      ...rules ? { style: dayStyles[profile.style]?.[1] ?? "", slots: rules } : {}
    }, instructions: [
      "Draft a single day of local activities. The user will review a provisional itinerary.",
      "Return at most maxVisits chronological non-overlapping visits in the inclusive local first/last time window.",
      "Each visit must include a local 24-hour time, endTime and a short Google Maps place category query or a known venue name.",
      "Leave room for transit or walking between visits. Do not assert opening hours, prices, available tickets, or route details.",
      "Use travel preferences only to choose activity, food, accessibility or timing requirements. Omit activities if the constraints cannot be met.",
      "Do not return rest or transport as visit queries.",
      ...rules ? [
        "Return at most one visit per slot. Exclude skip, free and transit slots. Respect every provided window and do not use the time reserved for non-visits.",
        "For a selected slot return one of the given Google place type IDs as choice. For auto slots return an empty choice."
      ] : []
    ].join(" ") });
    if (!Array.isArray(proposed?.visits) || proposed.visits.length > limit) throw fault(502, "aiError");
    const warnings = [];
    let lastTime = first;
    const slots = [];
    const draftedSlots = /* @__PURE__ */ new Set();
    for (const row of proposed.visits) {
      if (!planTime(row?.time) || !planTime(row?.endTime) || row.time < lastTime || row.endTime <= row.time || row.endTime > last || typeof row.query !== "string" || !row.query.trim() || row.query.length > 140) {
        warnings.push({ key: "draftInvalidSlot" });
        continue;
      }
      let query = row.query.trim();
      let type;
      let protection;
      if (rules) {
        const rule = Object.hasOwn(rules, row.slot) ? rules[row.slot] : null;
        const overlapping = Object.entries(rules).some(([slot, other]) => slot !== row.slot && other.first && other.last && other.kind !== "skip" && row.time < other.last && other.first < row.endTime);
        if (!rule || draftedSlots.has(row.slot) || ["skip", "free", "transit"].includes(rule.kind) || overlapping || rule.first && (row.time < rule.first || row.endTime > rule.last) || rule.kind === "select" && !rule.choices.includes(row.choice)) {
          warnings.push({ key: "daySlotMismatch", time: row.time });
          continue;
        }
        if (rule.kind === "select") {
          type = row.choice;
          query = choicesForSlot(row.slot)[type][1];
        }
        protection = rule.fixed ? "fixed" : void 0;
        draftedSlots.add(row.slot);
      }
      slots.push({ time: row.time, endTime: row.endTime, query, type, protection, slot: rules ? row.slot : void 0 });
      lastTime = row.endTime;
    }
    signal?.throwIfAborted();
    const matches = await Promise.allSettled(slots.map((slot) => maps.planningSearch(slot.query, location, lang, slot.type)));
    if (matches.length && matches.every((item) => item.status === "rejected")) throw matches[0].reason;
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: location.timezone }).format(/* @__PURE__ */ new Date());
    const accepted = [];
    const used = new Set(exclude);
    const town = normalize(location.name);
    for (const [index, slot] of slots.entries()) {
      signal?.throwIfAborted();
      const result = matches[index];
      const issue = /* @__PURE__ */ __name((key) => warnings.push({ key, time: slot.time }), "issue");
      if (result.status !== "fulfilled") {
        issue("draftPlaceError");
        continue;
      }
      const candidates = result.value.filter((place3) => !used.has(place3.id) && (!slot.type || place3.types?.includes(slot.type)) && (place3.nearby || place3.localities.some((name) => normalize(name) === town)));
      const choices = candidates.map((place3) => ({ place: place3, hours: openingStatus(place3, date2, minute(slot.time), minute(slot.endTime), today) })).filter((candidate) => candidate.hours);
      if (!choices.length) {
        issue(candidates.length ? "draftNoHours" : "draftNoPlace");
        continue;
      }
      const previous = accepted.at(-1);
      let selected;
      let transfer;
      for (const choice of choices.slice(0, 2)) {
        if (!previous) {
          selected = choice;
          break;
        }
        try {
          transfer = await maps.route(previous.place.id, choice.place.id, mode, lang);
        } catch {
          transfer = null;
        }
        const gap = 60 * (minute(slot.time) - minute(previous.endTime));
        if (transfer && transfer.seconds <= gap) {
          selected = choice;
          break;
        }
      }
      if (!selected) {
        issue("draftNoTransfer");
        continue;
      }
      used.add(selected.place.id);
      const { localities, regular, current, types, nearby, ...place2 } = selected.place;
      accepted.push({
        date: date2,
        time: slot.time,
        endTime: slot.endTime,
        place: place2,
        hours: selected.hours,
        slot: slot.slot,
        protection: slot.protection,
        ...previous ? { mode, transfer } : {}
      });
    }
    if (rules) {
      const filled = new Set(accepted.map((visit) => visit.slot));
      for (const [slot, rule] of Object.entries(rules)) if (rule.kind === "select" && !filled.has(slot)) {
        warnings.push({ key: "dayUnmetSlot", slot });
      }
    }
    return { visits: accepted, warnings };
  }, "plan");
}
__name(makePlanner, "makePlanner");

// weather-swap.mjs
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
var indoorKinds = ["museum", "art_gallery", "library"];
var minutes = /* @__PURE__ */ __name((value) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3)), "minutes");
var normalize2 = /* @__PURE__ */ __name((value) => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " "), "normalize");
var rainCodes = /* @__PURE__ */ new Set([51, 53, 55, 61, 63, 65, 80, 81, 82]);
var travelAdvisoryCodes = /* @__PURE__ */ new Set([56, 57, 66, 67, 71, 73, 75, 77, 85, 86, 95, 96, 99]);
function checkSwap(data, date2, time2, now = Date.now()) {
  const index = data.stops.findIndex((stop2) => stop2.date === date2 && stop2.time === time2);
  const stop = data.stops[index];
  if (!data.location || !stop?.endTime) throw fault(400, "swapMissingTiming");
  if (stop.protection && stop.protection !== "open") throw fault(409, "swapProtected");
  const local = new Intl.DateTimeFormat("sv-SE", {
    timeZone: data.location.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(new Date(now));
  if (date2 + " " + time2 <= local) throw fault(409, "swapPast");
  const previous = data.stops[index - 1];
  const following = data.stops[index + 1];
  return { stop, index, previous: previous?.date === date2 ? previous : null, following: following?.date === date2 ? following : null };
}
__name(checkSwap, "checkSwap");
function makeSwapReview(maps, weather, clock = Date.now, secret = randomBytes(32)) {
  const sign = /* @__PURE__ */ __name((payload) => createHmac("sha256", secret).update(payload).digest(), "sign");
  function makeTicket(data) {
    const payload = Buffer.from(JSON.stringify(data)).toString("base64url");
    return payload + "." + sign(payload).toString("base64url");
  }
  __name(makeTicket, "makeTicket");
  function readTicket(value, id) {
    if (typeof value !== "string" || value.length > 2048 || !/^[\w-]+\.[\w-]{43}$/.test(value)) throw fault(400, "swapStale");
    const [payload, sig] = value.split(".");
    if (!timingSafeEqual(sign(payload), Buffer.from(sig, "base64url"))) throw fault(400, "swapStale");
    try {
      const ticket = JSON.parse(Buffer.from(payload, "base64url").toString());
      if (ticket.id === id && ticket.expires > clock()) return ticket;
    } catch {
    }
    throw fault(409, "swapStale");
  }
  __name(readTicket, "readTicket");
  async function review(id, trip, { date: date2, time: time2, kind, mode, lang }, signal) {
    const { data, version } = trip;
    const { stop, previous, following } = checkSwap(data, date2, time2, clock());
    if (previous && (!previous.endTime || !previous.placeId) || following && !following.placeId) {
      throw fault(422, "swapNeighbor");
    }
    const { location } = data;
    const { hourly, checkedAt } = await weather.forecast(location, date2, date2);
    const format = new Intl.DateTimeFormat("en-GB", { timeZone: location.timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const overlapping = hourly.filter((hour) => {
      if (hour.day !== date2) return false;
      const m = minutes(format.format(new Date(hour.timestamp * 1e3)));
      return m < minutes(stop.endTime) && m + 60 > minutes(stop.time);
    });
    const forecastAvailable = overlapping.some((hour) => Number.isFinite(hour.precipitation) || Number.isInteger(hour.weather_code));
    if (overlapping.some((hour) => travelAdvisoryCodes.has(hour.weather_code))) {
      return { checkedAt, forecastAvailable, advisory: true, affected: [], choices: [] };
    }
    const affected = overlapping.filter((hour) => hour.precipitation > 0 || rainCodes.has(hour.weather_code));
    if (!affected.length) return { checkedAt, forecastAvailable, affected: [], choices: [] };
    signal?.throwIfAborted();
    const venues = await maps.planningSearch(kind.replaceAll("_", " "), location, lang, kind);
    const used = new Set(data.stops.map((stop2) => stop2.placeId).filter(Boolean));
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: location.timezone }).format(new Date(clock()));
    const options = venues.filter((place2) => !used.has(place2.id) && place2.types?.includes(kind) && (place2.nearby || place2.localities.some((name) => normalize2(name) === normalize2(location.name))));
    const choices = [];
    const hours2 = /* @__PURE__ */ __name((place2) => openingStatus(place2, date2, minutes(stop.time), minutes(stop.endTime), today), "hours");
    for (const venue of options.filter(hours2).slice(0, 2)) {
      signal?.throwIfAborted();
      const legs = [];
      if (previous) legs.push({ mode, from: previous.placeId, to: venue.id, gap: 60 * (minutes(time2) - minutes(previous.endTime)) });
      if (following) legs.push({ mode: following.mode ?? mode, from: venue.id, to: following.placeId, gap: 60 * (minutes(following.time) - minutes(stop.endTime)) });
      const routes = await Promise.all(legs.map(async (leg) => {
        const route = await maps.route(leg.from, leg.to, leg.mode, lang);
        return route && route.seconds <= leg.gap ? { mode: leg.mode, ...route } : null;
      }));
      if (routes.some((route) => !route)) continue;
      const { localities, regular, current, types, nearby, ...place2 } = venue;
      choices.push({ place: place2, hours: hours2(venue), routes, ticket: makeTicket({
        id,
        version,
        date: date2,
        time: time2,
        mode,
        placeId: place2.id,
        expires: clock() + 10 * 6e4
      }) });
    }
    return { checkedAt, forecastAvailable, affected: affected.map(({ timestamp, precipitation }) => ({ timestamp, precipitation })), choices };
  }
  __name(review, "review");
  return { review, readTicket };
}
__name(makeSwapReview, "makeSwapReview");

// maps.mjs
var placeId = /* @__PURE__ */ __name((value) => typeof value === "string" && /^[A-Za-z0-9_-]{1,256}$/.test(value), "placeId");
var travelModes = ["DRIVE", "WALK", "BICYCLE", "TRANSIT"];
var fields2 = ["id", "displayName", "formattedAddress", "businessStatus", "attributions"];
var detailFields = [
  ...fields2,
  "nationalPhoneNumber",
  "websiteUri",
  "googleMapsUri",
  "regularOpeningHours.weekdayDescriptions",
  "currentOpeningHours.weekdayDescriptions",
  "priceLevel",
  "reservable",
  "parkingOptions"
];

// budget.mjs
var currencyCode = /* @__PURE__ */ __name((value) => typeof value === "string" && /^[A-Z]{3}$/.test(value), "currencyCode");
var amounts = /^(?:0|[1-9]\d{0,8})(?:\.\d{1,3})?$/;
var amount = /* @__PURE__ */ __name((value) => typeof value === "string" && amounts.test(value), "amount");
var costKinds = ["food", "hotel", "transport", "admission", "activity", "other"];
var unitTypes = ["person", "party"];
var certaintyTypes = ["estimated", "confirmed"];
function parseBudget(body) {
  if (body == null) return;
  const { currency, people, ceiling } = body;
  if (!currencyCode(currency) || !Number.isSafeInteger(people) || people < 1 || people > 999 || ceiling !== "" && !amount(ceiling)) throw fault(400, "budgetInvalid");
  return { currency, people, ceiling };
}
__name(parseBudget, "parseBudget");
function parseCost(body) {
  if (body == null) return;
  const { value, kind, unit, certainty } = body;
  if (!amount(value) || !costKinds.includes(kind) || !unitTypes.includes(unit) || !certaintyTypes.includes(certainty)) {
    throw fault(400, "budgetInvalid");
  }
  return { value, kind, unit, certainty };
}
__name(parseCost, "parseCost");
function makeRateProvider(fetcher = fetch) {
  const cache = /* @__PURE__ */ new Map();
  const pending = /* @__PURE__ */ new Map();
  return async (base, quote) => {
    if (base === quote) return { base, quote, rate: 1, date: null };
    const key = base + "/" + quote;
    const now = Date.now();
    const existing = cache.get(key);
    if (existing?.until > now) return existing.data;
    if (pending.has(key)) return pending.get(key);
    if (pending.size >= 6) throw fault(429, "rateError");
    const work = (async () => {
      try {
        const response = await fetcher("https://api.frankfurter.dev/v2/rate/" + key, { signal: AbortSignal.timeout(5e3), redirect: "error" });
        if (!response.ok) throw fault(502, "rateError");
        const data = await response.json();
        if (data.base !== base || data.quote !== quote || !Number.isFinite(data.rate) || data.rate <= 0 || typeof data.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) throw fault(502, "rateError");
        if (cache.size >= 128) cache.delete(cache.keys().next().value);
        cache.set(key, { data: { date: data.date, base, quote, rate: data.rate }, until: now + 15 * 6e4 });
        return cache.get(key).data;
      } catch (error) {
        if (error.status) throw error;
        throw fault(502, "rateError");
      }
    })();
    pending.set(key, work);
    try {
      return await work;
    } finally {
      pending.delete(key);
    }
  };
}
__name(makeRateProvider, "makeRateProvider");

// router.mjs
function shareOrigin(host, baseUrl) {
  if (baseUrl) {
    let url;
    try {
      url = new URL(baseUrl);
    } catch {
      throw fault(503, "shareOrigin");
    }
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
      throw fault(503, "shareOrigin");
    }
    return url.origin;
  }
  return /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host ?? "") ? "http://" + host : null;
}
__name(shareOrigin, "shareOrigin");
var publicFiles = {
  "/": ["index.html", "text/html"],
  "/app.js": ["app.js", "text/javascript"],
  "/day-preferences.js": ["day-preferences.js", "text/javascript"],
  "/multi-day.js": ["multi-day.js", "text/javascript"],
  "/sw.js": ["sw.js", "text/javascript"],
  "/style.css": ["style.css", "text/css"]
};
var datePattern = /^\d{4}-\d{2}-\d{2}$/;
var timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
var date = /* @__PURE__ */ __name((value) => typeof value === "string" && datePattern.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value, "date");
var string2 = /* @__PURE__ */ __name((value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max, "string");
function itinerary(body) {
  const { destination, start, end, stops } = body;
  if (!string2(destination, 240) || !date(start) || !date(end) || start > end || !Array.isArray(stops) || stops.length > 2e3) throw fault(400, "invalid");
  const budget = parseBudget(body.budget);
  let dayProfiles;
  if (body.dayProfiles !== void 0) {
    if (!Array.isArray(body.dayProfiles) || body.dayProfiles.length > 2e3) throw fault(400, "dayInvalid");
    dayProfiles = body.dayProfiles.map((profile) => parseDayProfile(profile));
    if (dayProfiles.some((profile) => !profile || profile.date < start || profile.date > end) || new Set(dayProfiles.map((profile) => profile.date)).size !== dayProfiles.length) throw fault(400, "dayInvalid");
  }
  const clean = stops.map((stop) => {
    if (!stop || !date(stop.date) || stop.date < start || stop.date > end || typeof stop.time !== "string" || !timePattern.test(stop.time) || (typeof stop.name !== "string" || stop.name.length > 400 || !stop.name.trim() && !placeId(stop.placeId)) || stop.placeId != null && !placeId(stop.placeId) || stop.endTime != null && stop.endTime !== "" && (!planTime(stop.endTime) || stop.endTime <= stop.time) || stop.mode != null && !travelModes.includes(stop.mode) || stop.protection != null && !["open", "fixed", "reserved", "visited"].includes(stop.protection) || typeof stop.notes !== "string" || stop.notes.length > 2e3) throw fault(400, "invalid");
    const cost = parseCost(stop.cost);
    if (cost && !budget) throw fault(400, "budgetInvalid");
    return { ...cost ? { cost } : {}, date: stop.date, time: stop.time, name: stop.name.trim(), notes: stop.notes, ...stop.placeId ? { placeId: stop.placeId } : {}, ...stop.endTime ? { endTime: stop.endTime } : {}, ...stop.mode ? { mode: stop.mode } : {}, ...stop.protection && stop.protection !== "open" ? { protection: stop.protection } : {} };
  });
  clean.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  if (clean.some((stop, i) => i && stop.date === clean[i - 1].date && stop.time === clean[i - 1].time)) {
    throw fault(400, "duplicateTime");
  }
  if (clean.some((stop, i) => i && stop.date === clean[i - 1].date && clean[i - 1].endTime > stop.time)) {
    throw fault(400, "overlappingTime");
  }
  if (budget) {
    const total = clean.reduce((sum, stop) => {
      if (!stop.cost) return sum;
      return sum + Math.round(Number(stop.cost.value) * 1e3) * (stop.cost.unit === "person" ? budget.people : 1);
    }, 0);
    if (!Number.isSafeInteger(total)) throw fault(400, "budgetInvalid");
  }
  let location;
  if (body.location != null) {
    const { id, name, region, latitude, longitude, timezone } = body.location;
    if (!Number.isSafeInteger(id) || !string2(name, 120) || typeof region !== "string" || region.length > 180 || !coordinate(latitude, 90) || !coordinate(longitude, 180) || !validZone(timezone)) throw fault(400, "invalid");
    location = { id, name, region, latitude, longitude, timezone };
  }
  return { destination: destination.trim(), start, end, stops: clean, ...dayProfiles?.length ? { dayProfiles } : {}, ...budget ? { budget } : {}, ...location ? { location } : {} };
}
__name(itinerary, "itinerary");
async function readBody(req) {
  const chunks = [];
  let size = 0;
  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] ?? "")) throw fault(415, "invalid");
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) throw fault(413, "invalid");
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks));
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {
  }
  throw fault(400, "invalid");
}
__name(readBody, "readBody");
function buildRouter({ store, weather, maps, ai, rate, privateAccess, baseUrl, embedKey, readAsset, kick, stableSecret }) {
  const suggest = suggestionsWith(weather, ai);
  const plan = makePlanner(maps, ai);
  const swap = makeSwapReview(maps, weather, Date.now, stableSecret);
  return /* @__PURE__ */ __name(async function route(req, res) {
    const send = /* @__PURE__ */ __name((status, body) => {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify(body));
    }, "send");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; frame-src https://www.google.com; img-src 'self' data: https://*.googleusercontent.com https://*.gstatic.com");
    try {
      const { pathname, searchParams } = new URL(req.url, "http://localhost");
      if (privateAccess) {
        if (req.method === "POST" && pathname === "/api/private-login") {
          const { password } = await readBody(req);
          res.setHeader("Set-Cookie", privateAccess.login(req, password));
          return send(200, { ok: true });
        }
        if (req.method === "GET" && pathname === "/private-login.js") {
          const script = await readAsset("private-login.js");
          res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
          return res.end(script);
        }
        if (!privateAccess.authenticate(req) && !["/style.css", "/favicon.ico"].includes(pathname)) {
          if (req.method === "GET" && pathname === "/") {
            const page = await readAsset("private-login.html");
            res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
            return res.end(page);
          }
          throw fault(401, "privateRequired");
        }
        if (req.method === "POST" && pathname === "/api/private-logout") {
          res.setHeader("Set-Cookie", privateAccess.logout(req));
          return send(200, { ok: true });
        }
      }
      if (req.method === "GET" && pathname === "/api/private-status") {
        return send(200, { enabled: Boolean(privateAccess), ...req.identity ? { email: req.identity.email } : {} });
      }
      if (req.method === "GET" && pathname === "/api/my-trips") {
        if (!req.identity || !store.listAccount) throw fault(401, "privateRequired");
        return send(200, await store.listAccount(req.identity.account));
      }
      if (req.method === "GET" && pathname === "/go/maps") {
        const to = searchParams.get("to"), from = searchParams.get("from"), mode = searchParams.get("mode"), lang = searchParams.get("lang");
        const modeNames = { DRIVE: "driving", WALK: "walking", BICYCLE: "bicycling", TRANSIT: "transit" };
        if (!maps.resolve || !isOsmId(to) || from !== null && !isOsmId(from) || mode !== null && !Object.hasOwn(modeNames, mode) || !["ko", "en"].includes(lang)) throw fault(400, "invalid");
        const records = await maps.resolve(from ? [to, from] : [to], lang);
        if (records.some((record) => !record)) throw fault(404, "missingPlace");
        const coords = /* @__PURE__ */ __name((record) => record.latitude + "," + record.longitude, "coords");
        const directions = new URL("https://www.google.com/maps/dir/");
        directions.search = new URLSearchParams({
          api: "1",
          destination: coords(records[0]),
          ...from ? { origin: coords(records[1]) } : {},
          ...mode ? { travelmode: modeNames[mode] } : {}
        });
        res.writeHead(303, { Location: directions.href, "Cache-Control": "no-store" });
        return res.end();
      }
      if (req.method === "GET" && pathname === "/api/rate") {
        const base = searchParams.get("base"), quote = searchParams.get("quote");
        if (!currencyCode(base) || !currencyCode(quote)) throw fault(400, "budgetInvalid");
        return send(200, await rate(base, quote));
      }
      if (req.method === "POST" && pathname === "/api/draft") {
        const body = await readBody(req);
        const { location, first, last, preferences, limit, mode, lang, exclude } = body;
        if (!body.date || !date(body.date) || !planTime(first) || !planTime(last) || first >= last || !string2(location?.name, 120) || !coordinate(location.latitude, 90) || !coordinate(location.longitude, 180) || !validZone(location.timezone) || !travelModes.includes(mode) || !["ko", "en"].includes(lang) || typeof preferences !== "string" || preferences.length > 1200 || !Number.isInteger(limit) || limit < 1 || limit > 5 || !Array.isArray(exclude) || exclude.length > 2e3 || exclude.some((value) => !placeId(value))) throw fault(400, "draftInput");
        const today = new Intl.DateTimeFormat("sv-SE", { timeZone: location.timezone }).format(/* @__PURE__ */ new Date());
        if (body.date < today) throw fault(400, "draftInput");
        const profile = body.profile === void 0 ? void 0 : parseDayProfile(body.profile, { complete: true });
        if (body.profile !== void 0 && (!profile || profile.date !== body.date || profile.first !== first || profile.last !== last || profile.mode !== mode || profile.limit !== limit || profile.preferences !== preferences)) {
          throw fault(400, "dayInvalid");
        }
        const controller = new AbortController();
        res.once("close", () => controller.abort());
        const result = await plan({
          location: { name: location.name, latitude: location.latitude, longitude: location.longitude, timezone: location.timezone },
          date: body.date,
          first,
          last,
          preferences,
          limit,
          mode,
          lang,
          exclude,
          profile
        }, controller.signal);
        if (!res.destroyed) return send(200, result);
        return;
      }
      if (req.method === "POST" && pathname === "/api/suggestions") {
        const { start, end, lang, scope, origin, preferences, exclude, mode } = await readBody(req);
        if (!date(start) || !date(end) || start > end || !["ko", "en"].includes(lang) || !["global", "korea", "overseas"].includes(scope) || !["auto", "custom"].includes(mode) || typeof origin !== "string" || origin.length > 100 || typeof preferences !== "string" || preferences.length > 1200 || !Array.isArray(exclude) || exclude.length > 25 || exclude.some((name) => !string2(name, 120)) || mode === "custom" && !preferences.trim()) throw fault(400, "invalid");
        const controller = new AbortController();
        res.once("close", () => controller.abort());
        const result = await suggest({ start, end, lang, scope, origin, preferences, exclude, mode }, controller.signal);
        if (!res.destroyed) return send(200, result);
        return;
      }
      if (req.method === "GET" && pathname === "/api/maps/embed") {
        const key2 = embedKey;
        if (!key2) throw fault(503, "embedSetup");
        return send(200, { key: key2 });
      }
      if (req.method === "POST" && pathname === "/api/maps/search") {
        const { query, destination, lang, center } = await readBody(req);
        if (!string2(query, 140) || !string2(destination, 240) || !["ko", "en"].includes(lang) || center != null && (!coordinate(center.latitude, 90) || !coordinate(center.longitude, 180))) throw fault(400, "invalid");
        return send(200, await maps.search(
          query.trim(),
          destination.trim(),
          lang,
          center ? { latitude: center.latitude, longitude: center.longitude } : void 0
        ));
      }
      if (req.method === "GET" && pathname === "/api/maps/photos") {
        const id2 = searchParams.get("id"), lang = searchParams.get("lang");
        if (!placeId(id2) || !["ko", "en"].includes(lang)) throw fault(400, "invalid");
        return send(200, await maps.photos(id2, lang));
      }
      if (req.method === "GET" && pathname === "/api/maps/place") {
        const id2 = searchParams.get("id");
        const lang = searchParams.get("lang");
        if (!placeId(id2) || !["ko", "en"].includes(lang)) throw fault(400, "invalid");
        return send(200, await maps.details(id2, lang));
      }
      if (req.method === "GET" && pathname === "/api/maps/route") {
        const origin = searchParams.get("origin");
        const destination = searchParams.get("destination");
        const mode = searchParams.get("mode");
        const lang = searchParams.get("lang");
        if (!placeId(origin) || !placeId(destination) || origin === destination || !travelModes.includes(mode) || !["ko", "en"].includes(lang)) throw fault(400, "invalid");
        return send(200, await maps.route(origin, destination, mode, lang));
      }
      if (req.method === "GET" && pathname === "/api/destinations") {
        const name = searchParams.get("q")?.trim();
        const language = searchParams.get("lang");
        if (!string2(name, 120) || name.length < 2 || !["ko", "en"].includes(language)) throw fault(400, "invalid");
        return send(200, await weather.search(name, language));
      }
      if (req.method === "GET" && pathname === "/api/forecast") {
        const number = /* @__PURE__ */ __name((name) => {
          const value = searchParams.get(name);
          return value?.trim() ? Number(value) : NaN;
        }, "number");
        const latitude = number("lat");
        const longitude = number("lon");
        const timezone = searchParams.get("tz");
        const start = searchParams.get("start");
        const end = searchParams.get("end");
        if (!coordinate(latitude, 90) || !coordinate(longitude, 180) || !validZone(timezone) || !date(start) || !date(end) || start > end) throw fault(400, "invalid");
        return send(200, await weather.forecast({ latitude, longitude, timezone }, start, end));
      }
      if (req.method === "GET" && pathname === "/favicon.ico") {
        res.writeHead(204);
        res.end();
        return;
      }
      const asset = publicFiles[pathname];
      if (req.method === "GET" && Object.hasOwn(publicFiles, pathname)) {
        const data = await readAsset(asset[0]);
        res.writeHead(200, { "Content-Type": asset[1] + "; charset=utf-8", ...privateAccess ? { "Cache-Control": "no-store" } : {} });
        res.end(data);
        return;
      }
      if (req.method === "POST" && pathname === "/api/trips") {
        return send(201, await store.create(itinerary(await readBody(req)), req.identity?.account));
      }
      const match = pathname.match(/^\/api\/trips\/([\w-]{43})(\/(?:shares|share-qr|weather|weather-swap|weather-history|import))?$/);
      if (!match) throw fault(404, "unavailable");
      const [, id, section] = match;
      const shares = section === "/shares";
      const capability = req.headers.authorization?.match(/^Bearer ([\w-]{43})$/)?.[1];
      const key = req.identity ? { capability, account: req.identity.account } : capability;
      if (section === "/import") {
        if (req.method !== "POST") throw fault(405, "invalid");
        if (!req.identity || !store.importShare) throw fault(401, "privateRequired");
        return send(201, await store.importShare(id, key));
      }
      if (section === "/share-qr") {
        if (req.method !== "POST") throw fault(405, "invalid");
        const { secret } = await readBody(req);
        if (typeof secret !== "string" || !/^[\w-]{43}$/.test(secret)) throw fault(400, "invalid");
        await store.verifyShare(id, key, secret);
        const origin = shareOrigin(req.headers.host, baseUrl);
        if (!origin) throw fault(503, "shareOrigin");
        const url = new URL("/", origin);
        url.hash = new URLSearchParams({ id, key: secret });
        return send(200, { image: await import_server.default.toDataURL(url.href, { width: 300, errorCorrectionLevel: "M" }) });
      }
      if (section === "/weather-history") {
        if (req.method === "GET") return send(200, await store.weatherHistory(id, key));
        if (req.method !== "POST") throw fault(405, "invalid");
        const { version } = await readBody(req);
        if (!Number.isSafeInteger(version)) throw fault(400, "invalid");
        return send(200, await store.undoWeatherSwap(id, key, version));
      }
      if (section === "/weather-swap") {
        if (!["POST", "PUT"].includes(req.method)) throw fault(405, "invalid");
        const trip = await store.read(id, key);
        if (trip.permission !== "owner") throw fault(403, "ownerOnly");
        const body = await readBody(req);
        if (req.method === "POST") {
          if (!date(body.date) || !planTime(body.time) || !indoorKinds.includes(body.kind) || !travelModes.includes(body.mode) || !["ko", "en"].includes(body.lang)) throw fault(400, "invalid");
          const controller = new AbortController();
          res.once("close", () => controller.abort());
          const result = await swap.review(id, trip, body, controller.signal);
          if (!res.destroyed) return send(200, result);
          return;
        }
        const ticket = swap.readTicket(body.ticket, id);
        if (trip.version !== ticket.version) throw fault(409, "swapStale");
        const { index, stop } = checkSwap(trip.data, ticket.date, ticket.time);
        const { cost: oldCost, ...replacement } = stop;
        replacement.placeId = ticket.placeId;
        replacement.name = "";
        replacement.notes = "";
        replacement.mode = ticket.mode;
        const stops = trip.data.stops.with(index, replacement);
        return send(200, await store.update(id, key, ticket.version, { ...trip.data, stops }, "weatherSwap"));
      }
      if (section === "/weather") {
        if (req.method === "GET") return send(200, await store.readWeather(id, key));
        if (req.method !== "PUT") throw fault(405, "invalid");
        const { interval } = await readBody(req);
        if (interval !== null && ![3, 6, 12, 24].includes(interval)) throw fault(400, "invalid");
        await store.watchWeather(id, key, interval, Date.now());
        kick();
        return send(200, await store.readWeather(id, key));
      }
      if (!shares && req.method === "GET") return send(200, await store.read(id, key));
      if (!shares && req.method === "PUT") {
        const body = await readBody(req);
        if (!Number.isSafeInteger(body.version)) throw fault(400, "invalid");
        return send(200, await store.update(id, key, body.version, itinerary(body)));
      }
      if (shares && req.method === "GET") return send(200, await store.listShares(id, key));
      if (shares && req.method === "PATCH") {
        const { managementId, permission, snapshot } = await readBody(req);
        if (typeof managementId !== "string" || !/^[a-f0-9]{64}$/.test(managementId) || !["view", "edit"].includes(permission) || typeof snapshot !== "boolean" || snapshot && permission !== "view") throw fault(400, "invalid");
        await store.configureShare(id, key, managementId, { permission, snapshot });
        return send(200, await store.listShares(id, key));
      }
      if (shares && req.method === "POST") {
        const body = await readBody(req);
        if (!["view", "edit"].includes(body.permission) || typeof body.snapshot !== "boolean" || body.snapshot && body.permission !== "view" || !Number.isInteger(body.hours) || body.hours < 1 || body.hours > 720) throw fault(400, "invalid");
        const origin = shareOrigin(req.headers.host, baseUrl);
        return send(201, { ...await store.share(id, key, body), origin });
      }
      if (shares && req.method === "DELETE") {
        const { secret, managementId } = await readBody(req);
        if (managementId !== void 0 ? typeof managementId !== "string" || !/^[a-f0-9]{64}$/.test(managementId) : typeof secret !== "string" || !/^[\w-]{43}$/.test(secret)) throw fault(400, "invalid");
        await store.revoke(id, key, secret, managementId);
        return send(200, { revoked: true });
      }
      throw fault(405, "invalid");
    } catch (error) {
      if (!error.status) console.error(error.name, error.code ?? "serverError");
      if (!res.headersSent && !res.destroyed) send(error.status ?? 500, { error: error.status ? error.code : "serverError" });
    }
  }, "route");
}
__name(buildRouter, "buildRouter");

// github-store.mjs
import { createCipheriv, createDecipheriv, createHash, randomBytes as randomBytes2 } from "node:crypto";
var idToken = /* @__PURE__ */ __name(() => randomBytes2(32).toString("base64url"), "idToken");
var sha = /* @__PURE__ */ __name((value) => createHash("sha256").update(value).digest("hex"), "sha");
var empty = /* @__PURE__ */ __name(() => ({ schema: 1, trips: {} }), "empty");
function githubContents(env, fetcher = fetch) {
  const match = /^([A-Za-z0-9-]{1,39})\/([A-Za-z0-9_.-]{1,100})$/.exec(env.GITHUB_TRIP_REPO ?? "");
  const token = env.GITHUB_TRIP_TOKEN;
  const encoded = env.TRIP_DATA_KEY ?? "";
  if (!match || !token || !/^[A-Za-z0-9_-]{43}$/.test(encoded)) throw fault(503, "githubSetup");
  const key = Buffer.from(encoded, "base64url");
  if (key.length !== 32) throw fault(503, "githubSetup");
  const repo = "https://api.github.com/repos/" + match[1] + "/" + match[2];
  const file = repo + "/contents/world-trip-state.enc.json";
  let verifiedUntil = 0;
  async function api(url, method = "GET", payload) {
    try {
      const reply = await fetcher(url, {
        method,
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(8e3),
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github+json",
          "User-Agent": "WorldTripAI personal planner",
          "X-GitHub-Api-Version": "2026-03-10",
          ...payload ? { "Content-Type": "application/json" } : {}
        },
        body: payload ? JSON.stringify(payload) : void 0
      });
      if (reply.status === 429 || reply.status === 403 && reply.headers.get("x-ratelimit-remaining") === "0") throw fault(429, "githubBusy");
      return reply;
    } catch (error) {
      if (error.status) throw error;
      throw fault(502, "githubError");
    }
  }
  __name(api, "api");
  async function ensurePrivate() {
    if (Date.now() < verifiedUntil) return;
    const result = await api(repo);
    if (!result.ok) throw fault(503, "githubSetup");
    const info = await result.json();
    if (info.private !== true || info.archived === true) throw fault(503, "githubPrivate");
    verifiedUntil = Date.now() + 6e4;
  }
  __name(ensurePrivate, "ensurePrivate");
  function encrypt(state) {
    const iv = randomBytes2(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(Buffer.from("world-trip-state-v1"));
    const bytes = Buffer.concat([cipher.update(JSON.stringify(state), "utf8"), cipher.final()]);
    if (bytes.length > 65e4) throw fault(507, "githubFull");
    return JSON.stringify({
      version: 1,
      iv: iv.toString("base64url"),
      tag: cipher.getAuthTag().toString("base64url"),
      data: bytes.toString("base64url")
    });
  }
  __name(encrypt, "encrypt");
  function decrypt(value) {
    try {
      const packet = JSON.parse(value);
      if (packet.version !== 1) throw new Error();
      const cipher = createDecipheriv("aes-256-gcm", key, Buffer.from(packet.iv, "base64url"));
      cipher.setAAD(Buffer.from("world-trip-state-v1"));
      cipher.setAuthTag(Buffer.from(packet.tag, "base64url"));
      const state = JSON.parse(Buffer.concat([cipher.update(Buffer.from(packet.data, "base64url")), cipher.final()]));
      if (state.schema !== 1 || !state.trips || typeof state.trips !== "object" || Array.isArray(state.trips)) throw new Error();
      return state;
    } catch {
      throw fault(503, "githubDataKey");
    }
  }
  __name(decrypt, "decrypt");
  return {
    async read() {
      await ensurePrivate();
      const result = await api(file);
      if (result.status === 404) return { state: empty(), sha: void 0 };
      if (!result.ok) throw fault(502, "githubError");
      const data = await result.json();
      if (data.type !== "file" || data.encoding !== "base64" || typeof data.content !== "string" || !/^[a-f0-9]{40}$/i.test(data.sha)) {
        throw fault(502, "githubError");
      }
      return { state: decrypt(Buffer.from(data.content, "base64").toString()), sha: data.sha };
    },
    async write(state, revision) {
      await ensurePrivate();
      const content = Buffer.from(encrypt(state)).toString("base64");
      const result = await api(file, "PUT", { message: "Update encrypted travel data", content, ...revision ? { sha: revision } : {} });
      if (result.status === 409 || result.status === 422) throw fault(409, "githubConflict");
      if (!result.ok) throw fault(502, "githubError");
    }
  };
}
__name(githubContents, "githubContents");
function openGitHubStore(env, fetcher = fetch) {
  const contents = githubContents(env, fetcher);
  const now = Date.now;
  let writes = Promise.resolve();
  function mutate(change) {
    const operation = writes.then(async () => {
      for (let i = 0; i < 3; i++) {
        const { state, sha: sha2 } = await contents.read();
        const { value, changed = true } = change(state);
        if (!changed) return value;
        try {
          await contents.write(state, sha2);
          return value;
        } catch (error) {
          if (error.code !== "githubConflict") throw error;
        }
      }
      throw fault(409, "conflict");
    });
    writes = operation.catch(() => {
    });
    return operation;
  }
  __name(mutate, "mutate");
  async function inspect(query) {
    const { state } = await contents.read();
    return query(state);
  }
  __name(inspect, "inspect");
  function access(state, id, key) {
    const trip = state.trips[id];
    if (!trip) throw fault(404, "unavailable");
    const capability = typeof key === "string" ? key : key?.capability;
    const account = typeof key === "object" ? key?.account : void 0;
    if (trip.account && account === trip.account) return { trip, permission: "owner" };
    if (!capability) throw fault(404, "unavailable");
    const secret = sha(capability);
    if (!trip.account && trip.owner === secret) return { trip, permission: "owner" };
    const share = trip.shares[secret];
    if (!share || share.expires <= now()) throw fault(404, "unavailable");
    return { trip, permission: share.permission, snapshot: share.snapshot };
  }
  __name(access, "access");
  function owner(state, id, key) {
    const { trip, permission } = access(state, id, key);
    if (permission !== "owner") throw fault(403, "ownerOnly");
    return trip;
  }
  __name(owner, "owner");
  function visible(trip, permission, snapshot) {
    return { ...snapshot ?? { data: trip.data, version: trip.version }, permission };
  }
  __name(visible, "visible");
  function update(trip, version, data, reason = "manual") {
    if (trip.version !== version) throw fault(409, "conflict");
    const weatherKey = /* @__PURE__ */ __name((value) => JSON.stringify([value.start, value.end, value.location]), "weatherKey");
    if (trip.weather && weatherKey(trip.data) !== weatherKey(data)) {
      trip.weather = data.location ? { interval: trip.weather.interval, due: now(), result: null } : null;
    }
    trip.undo = reason === "weatherSwap" ? { version: version + 1, previous: trip.data } : null;
    trip.data = data;
    trip.version++;
    if (reason !== "manual") {
      trip.history.unshift({ version: trip.version, changed: now(), reason });
      if (trip.history.length > 20) trip.history.length = 20;
    }
  }
  __name(update, "update");
  const shares = /* @__PURE__ */ __name((trip) => Object.entries(trip.shares).map(([managementId, row]) => ({
    managementId,
    permission: row.permission,
    expires: row.expires,
    snapshot: Boolean(row.snapshot)
  })).sort((a, b) => b.expires - a.expires), "shares");
  function finish(state, id, lease, next, result) {
    const weather = state.trips[id]?.weather;
    if (!weather || weather.lease !== lease) return { changed: false };
    Object.assign(weather, { lease: null, due: next, result });
    return {};
  }
  __name(finish, "finish");
  return {
    create(data, account) {
      const id = idToken(), key = idToken();
      return mutate((state) => {
        state.trips[id] = { owner: sha(key), ...account ? { account } : {}, data, version: 1, shares: {}, weather: null, history: [], undo: null };
        return { value: { id, ...account ? {} : { key }, data, version: 1, permission: "owner" } };
      });
    },
    listAccount(account) {
      if (!account) throw fault(401, "privateRequired");
      return inspect((state) => Object.entries(state.trips).filter(([, trip]) => trip.account === account).map(([id, trip]) => ({ id, destination: trip.data.destination, start: trip.data.start, end: trip.data.end })).sort((a, b) => b.start.localeCompare(a.start)));
    },
    importShare(id, key) {
      const account = key?.account;
      if (!account) throw fault(401, "privateRequired");
      const copyId = idToken();
      return mutate((state) => {
        const { trip, permission, snapshot } = access(state, id, key);
        if (permission === "owner") throw fault(400, "importOwner");
        const data = structuredClone(snapshot?.data ?? trip.data);
        state.trips[copyId] = { account, owner: sha(idToken()), data, version: 1, shares: {}, weather: null, history: [], undo: null };
        return { value: { id: copyId, data, version: 1, permission: "owner" } };
      });
    },
    read(id, key) {
      return inspect((state) => {
        const { trip, permission, snapshot } = access(state, id, key);
        return visible(trip, permission, snapshot);
      });
    },
    update(id, key, version, data, reason = "manual") {
      return mutate((state) => {
        const { trip, permission } = access(state, id, key);
        if (permission === "view") throw fault(403, "readOnly");
        if (reason !== "manual" && permission !== "owner") throw fault(403, "ownerOnly");
        update(trip, version, data, reason);
        return { value: visible(trip, permission) };
      });
    },
    share(id, key, { permission, snapshot, hours: hours2 }) {
      const secret = idToken(), managementId = sha(secret);
      return mutate((state) => {
        const trip = owner(state, id, key);
        trip.shares[managementId] = {
          permission,
          expires: now() + hours2 * 36e5,
          snapshot: snapshot ? { version: trip.version, data: trip.data } : null
        };
        return { value: { secret, managementId } };
      });
    },
    listShares(id, key) {
      return inspect((state) => shares(owner(state, id, key)));
    },
    configureShare(id, key, managementId, { permission, snapshot }) {
      return mutate((state) => {
        const trip = owner(state, id, key);
        const row = trip.shares[managementId];
        if (!row || row.expires <= now()) throw fault(404, "unavailable");
        row.permission = permission;
        row.snapshot = snapshot ? row.snapshot ?? { version: trip.version, data: trip.data } : null;
        return {};
      });
    },
    verifyShare(id, key, secret) {
      return inspect((state) => {
        const share = owner(state, id, key).shares[sha(secret)];
        if (!share || share.expires <= now()) throw fault(404, "unavailable");
      });
    },
    revoke(id, key, secret, managementId) {
      return mutate((state) => {
        const trip = owner(state, id, key);
        const ref = managementId ?? sha(secret);
        if (!trip.shares[ref]) return { changed: false };
        delete trip.shares[ref];
        return {};
      });
    },
    weatherHistory(id, key) {
      return inspect((state) => {
        const { trip, permission, snapshot } = access(state, id, key);
        return snapshot ? { history: [], canRestore: false } : { history: trip.history, canRestore: permission === "owner" && trip.undo?.version === trip.version };
      });
    },
    undoWeatherSwap(id, key, version) {
      return mutate((state) => {
        const trip = owner(state, id, key);
        if (trip.undo?.version !== version) throw fault(409, "swapStale");
        update(trip, version, trip.undo.previous, "weatherRestore");
        return { value: visible(trip, "owner") };
      });
    },
    readWeather(id, key) {
      return inspect((state) => {
        const { trip, permission, snapshot } = access(state, id, key);
        return snapshot ? { interval: null, result: null } : { interval: trip.weather?.interval ?? null, result: trip.weather?.result ?? null, permission };
      });
    },
    watchWeather(id, key, interval, time2) {
      return mutate((state) => {
        const trip = owner(state, id, key);
        if (interval !== null && !trip.data.location) throw fault(400, "weatherNoLocation");
        trip.weather = interval === null ? null : { interval, due: time2, result: null };
        return {};
      });
    },
    claimWeather(time2) {
      return mutate((state) => {
        const jobs = Object.entries(state.trips).filter(([, trip]) => Number.isFinite(trip.weather?.due) && trip.weather.due <= time2).sort(([, a], [, b]) => a.weather.due - b.weather.due).slice(0, 4);
        return { changed: jobs.length > 0, value: jobs.map(([id, { data, weather }]) => {
          const lease = idToken();
          Object.assign(weather, { lease, due: time2 + 6e5 });
          return { id, lease, data, interval: weather.interval, previous: weather.result };
        }) };
      });
    },
    finishWeather(id, lease, next, result) {
      return mutate((state) => finish(state, id, lease, next, result));
    },
    failWeather(id, lease, retry, next, at) {
      return mutate((state) => {
        const result = state.trips[id]?.weather?.result ?? {};
        const failures = result.state === "weatherFailed" ? (result.failures ?? 0) + 1 : 1;
        return finish(state, id, lease, failures < 3 ? retry : next, { ...result, state: "weatherFailed", failedAt: at, failures: failures < 3 ? failures : 0 });
      });
    },
    close() {
    }
  };
}
__name(openGitHubStore, "openGitHubStore");

// private-access.mjs
import { createHash as createHash2, createHmac as createHmac2, randomBytes as randomBytes3, timingSafeEqual as timingSafeEqual2 } from "node:crypto";
var eightHours = 8 * 36e5;
var digest = /* @__PURE__ */ __name((value) => createHash2("sha256").update(value).digest(), "digest");
var isLoopback = /* @__PURE__ */ __name((value) => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(value), "isLoopback");
function makePrivateAccess(env = process.env, clock = Date.now, secret = randomBytes3(32)) {
  const value = env.PRIVATE_ACCESS_PASSWORD;
  if (!value) return null;
  if (value.length < 16 || value.length > 200) throw new Error("PRIVATE_ACCESS_PASSWORD must have 16\u2013200 characters");
  const password = digest(value);
  let tries = 0, nextReset = 0;
  const sign = /* @__PURE__ */ __name((payload) => createHmac2("sha256", secret).update(payload).digest(), "sign");
  function local(req) {
    const host = req.headers.host ?? "";
    return env.PRIVATE_ACCESS_ALLOW_LOOPBACK === "1" && isLoopback(req.socket.remoteAddress) && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host);
  }
  __name(local, "local");
  const cookieName = /* @__PURE__ */ __name((req) => local(req) ? "wta-private-local" : "__Host-wta-private", "cookieName");
  function cookie(req, value2, max) {
    return cookieName(req) + "=" + value2 + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + max + (local(req) ? "" : "; Secure");
  }
  __name(cookie, "cookie");
  function authenticate(req) {
    const pair = req.headers.cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith(cookieName(req) + "="));
    const token = pair?.slice(pair.indexOf("=") + 1);
    if (!token || !/^\d{13}_[\w-]{22}\.[\w-]{43}$/.test(token)) return false;
    const [payload, signature] = token.split(".");
    const expiry = Number(payload.split("_")[0]);
    const time2 = clock();
    return expiry > time2 && expiry <= time2 + eightHours && timingSafeEqual2(sign(payload), Buffer.from(signature, "base64url"));
  }
  __name(authenticate, "authenticate");
  return {
    authenticate,
    login(req, input) {
      const time2 = clock();
      if (time2 >= nextReset) {
        tries = 0;
        nextReset = time2 + 6e4;
      }
      if (tries >= 8) throw fault(429, "privateRate");
      if (typeof input !== "string" || input.length > 200 || !timingSafeEqual2(digest(input), password)) {
        tries++;
        throw fault(401, "privateInvalid");
      }
      tries = 0;
      const payload = String(time2 + eightHours) + "_" + randomBytes3(16).toString("base64url");
      return cookie(req, payload + "." + sign(payload).toString("base64url"), eightHours / 1e3);
    },
    logout(req) {
      return cookie(req, "", 0);
    }
  };
}
__name(makePrivateAccess, "makePrivateAccess");

// cloudflare-ai.mjs
var freeModel = "@cf/meta/llama-3.1-8b-instruct";
function makeCloudflareAI(env = process.env, fetcher = fetch) {
  const account = env.CLOUDFLARE_ACCOUNT_ID ?? "";
  const token = env.CLOUDFLARE_AI_TOKEN;
  let requests = 0;
  let active = 0;
  let reset = 0;
  return /* @__PURE__ */ __name(async function run({ input, signal, instructions, schema: schema3 }) {
    if (!/^[a-f0-9]{32}$/i.test(account) || !token) throw fault(503, "freeAiSetup");
    if (Date.now() >= reset) {
      requests = 0;
      reset = Date.now() + 6e4;
    }
    if (requests >= 8 || active >= 2) throw fault(429, "aiBusy");
    requests++;
    active++;
    try {
      const timeout = AbortSignal.timeout(2e4);
      const response = await fetcher("https://api.cloudflare.com/client/v4/accounts/" + account + "/ai/run/" + freeModel, {
        method: "POST",
        redirect: "error",
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({
          max_tokens: 1500,
          messages: [
            { role: "system", content: instructions + " Return JSON matching the supplied schema." },
            { role: "user", content: JSON.stringify(input) }
          ],
          response_format: { type: "json_schema", json_schema: schema3 }
        })
      });
      if (response.status === 429) throw fault(429, "aiBusy");
      if ([401, 403].includes(response.status)) throw fault(503, "freeAiSetup");
      if (!response.ok) throw fault(502, "aiError");
      const envelope = await response.json();
      if (envelope.success !== true) throw fault(502, "aiError");
      const result = envelope.result?.response;
      const object = typeof result === "string" ? JSON.parse(result) : result;
      if (!object || typeof object !== "object" || Array.isArray(object)) throw fault(502, "aiError");
      return object;
    } catch (error) {
      if (error.status) throw error;
      throw fault(502, "aiError");
    } finally {
      active--;
    }
  }, "run");
}
__name(makeCloudflareAI, "makeCloudflareAI");

// weather-monitor.mjs
var day = 864e5;
var localDate = /* @__PURE__ */ __name((ms, zone) => new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(new Date(ms)), "localDate");
var addDays = /* @__PURE__ */ __name((date2, days2) => new Date(Date.parse(date2) + days2 * day).toISOString().slice(0, 10), "addDays");
function nextWeatherCheck(trip, interval, now) {
  const { start, end, location } = trip;
  if (!location) return null;
  const { timezone } = location;
  const today = localDate(now, timezone);
  if (today > end) return null;
  if (today >= start) {
    const next = now + interval * 36e5;
    return localDate(next, timezone) <= end ? next : null;
  }
  const date2 = [7, 3, 1, 0].map((days2) => addDays(start, -days2)).find((day2) => day2 > today);
  const utc = Date.parse(date2);
  const formatter = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone });
  let low = utc - 2 * day, high = utc + 2 * day;
  while (high - low > 1e3) {
    const mid = Math.floor((low + high) / 2);
    if (formatter.format(new Date(mid)) < date2) low = mid;
    else high = mid;
  }
  return high;
}
__name(nextWeatherCheck, "nextWeatherCheck");
function createWeatherMonitor(store, weather, clock = Date.now) {
  let busy = false;
  let stopped = false;
  async function run() {
    if (busy || stopped) return;
    busy = true;
    try {
      for (const job of await store.claimWeather(clock())) {
        if (stopped) break;
        const now = clock();
        const next = nextWeatherCheck(job.data, job.interval, now);
        const { start, end, location } = job.data;
        if (!location || localDate(now, location.timezone) > end) {
          await store.finishWeather(job.id, job.lease, null, { state: "ended" });
          continue;
        }
        try {
          const { hourly, checkedAt } = await weather.forecast(location, start, end);
          if (stopped) break;
          const days2 = [...Map.groupBy(hourly, (row) => row.day)].map(([date2, hours2]) => {
            const rain = hours2.map((row) => row.precipitation_probability).filter(Number.isFinite);
            const precipitation = hours2.map((row) => row.precipitation).filter(Number.isFinite);
            return {
              date: date2,
              maxRainChance: rain.length ? Math.max(...rain) : null,
              totalPrecipitation: precipitation.length ? precipitation.reduce((sum, value) => sum + value, 0) : null
            };
          });
          const prior = new Map((job.previous?.days ?? []).map((day2) => [day2.date, day2]));
          const rainIncreased = days2.filter((day2) => {
            const previous = prior.get(day2.date)?.totalPrecipitation;
            return Number.isFinite(previous) && Number.isFinite(day2.totalPrecipitation) && day2.totalPrecipitation > previous;
          }).map((day2) => day2.date);
          await store.finishWeather(job.id, job.lease, next, { state: days2.length ? "checked" : "outsideForecast", checkedAt, days: days2, rainIncreased });
        } catch {
          if (stopped) break;
          const retry = now + 15 * 6e4;
          const sameDay = localDate(retry, location.timezone) <= end;
          await store.failWeather(job.id, job.lease, sameDay ? Math.min(retry, next ?? retry) : null, next, new Date(now).toISOString());
        }
      }
    } finally {
      busy = false;
    }
  }
  __name(run, "run");
  return { run, stop() {
    stopped = true;
  } };
}
__name(createWeatherMonitor, "createWeatherMonitor");

// worker.mjs
function makeWorkerRuntime(env, fetcher = fetch) {
  const useAccess = env.ACCESS_TEAM_DOMAIN !== void 0 || env.ACCESS_AUDIENCE !== void 0;
  if (!useAccess && !env.PRIVATE_ACCESS_PASSWORD) throw fault(503, "accessSetup");
  const key = Buffer.from(env.TRIP_DATA_KEY ?? "", "base64url");
  if (key.length !== 32) throw fault(503, "githubSetup");
  const secret = /* @__PURE__ */ __name((purpose) => createHmac3("sha256", key).update(purpose).digest(), "secret");
  const store = openGitHubStore(env, fetcher);
  const weather = makeWeatherProvider({ OPEN_METEO_EVALUATION: env.OPEN_METEO_EVALUATION }, fetcher);
  const maps = makeOsmProvider(fetcher);
  const ai = makeCloudflareAI(env, fetcher);
  const privateAccess = useAccess ? null : makePrivateAccess(
    { PRIVATE_ACCESS_PASSWORD: env.PRIVATE_ACCESS_PASSWORD },
    Date.now,
    secret("private-access:" + env.PRIVATE_ACCESS_PASSWORD)
  );
  const identify = useAccess ? makeAccessIdentity(env, fetcher) : null;
  const rate = makeRateProvider(fetcher);
  const monitor = createWeatherMonitor(store, weather);
  return {
    async handle(request, ctx) {
      const accountData = identify ? await identify(request.headers) : null;
      const identity = accountData ? { email: accountData.email, account: secret("account:" + accountData.subject).toString("hex") } : void 0;
      const origin = new URL(request.url).origin;
      const readAsset = /* @__PURE__ */ __name(async (filename) => {
        const response = await env.ASSETS.fetch(new Request(origin + "/" + filename));
        if (!response.ok) throw fault(response.status, "unavailable");
        return await response.arrayBuffer();
      }, "readAsset");
      const router = buildRouter({
        store,
        weather,
        maps,
        ai,
        rate,
        privateAccess,
        readAsset,
        stableSecret: secret("weather-approval"),
        baseUrl: env.PUBLIC_BASE_URL || origin,
        kick: /* @__PURE__ */ __name(() => ctx.waitUntil(monitor.run().catch((error) => console.error(error.name))), "kick")
      });
      const url = new URL(request.url);
      const headers = Object.fromEntries(request.headers);
      headers.host = url.host;
      const req = {
        url: url.pathname + url.search,
        method: request.method,
        headers,
        identity,
        socket: { remoteAddress: "" },
        async *[Symbol.asyncIterator]() {
          if (request.body) yield* request.body;
        }
      };
      const resultHeaders = new Headers();
      let status = 500, body = null;
      const res = {
        headersSent: false,
        destroyed: false,
        setHeader(name, value) {
          resultHeaders.set(name, value);
        },
        writeHead(code, values = {}) {
          status = code;
          for (const [key2, value] of Object.entries(values)) resultHeaders.set(key2, value);
          this.headersSent = true;
        },
        end(value = null) {
          body = value;
        },
        once(name, callback) {
          if (name === "close") request.signal.addEventListener("abort", callback, { once: true });
        }
      };
      await router(req, res);
      return new Response(body, { status, headers: resultHeaders });
    },
    scheduled() {
      return monitor.run();
    }
  };
}
__name(makeWorkerRuntime, "makeWorkerRuntime");
var runtimes = /* @__PURE__ */ new WeakMap();
function runtime(env) {
  if (!runtimes.has(env)) runtimes.set(env, makeWorkerRuntime(env));
  return runtimes.get(env);
}
__name(runtime, "runtime");
var worker_default = {
  async fetch(request, env, ctx) {
    try {
      return await runtime(env).handle(request, ctx);
    } catch (error) {
      return Response.json({ error: error.status ? error.code : "serverError" }, {
        status: error.status ?? 500,
        headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
      });
    }
  },
  scheduled(_event, env, ctx) {
    ctx.waitUntil(runtime(env).scheduled());
  }
};
export {
  worker_default as default,
  makeWorkerRuntime
};
//# sourceMappingURL=worker.js.map
