"use strict";

Object.defineProperty(exports, "__esModule", { value: true });

/**
 * Shim for lib0/error that avoids calling `new Error()` during module initialization.
 *
 * lib0's decoding module pre-creates Error constants like:
 *   const errorUnexpectedEndOfArray = error.create('Unexpected end of array')
 *
 * Calling `new Error()` at init time triggers the Next.js dev overlay, which
 * intercepts Error constructor calls and shows them as runtime errors — even
 * though they are never thrown.
 *
 * This shim uses `Object.create(Error.prototype)` instead, which produces a
 * valid Error instance (instanceof Error === true) without calling the
 * constructor. When yjs actually throws one of these errors, it will behave
 * identically — the message, name, and prototype chain are all preserved.
 */

exports.create = function (s) {
  var e = Object.create(Error.prototype);
  e.message = s;
  e.name = "Error";
  return e;
};

exports.methodUnimplemented = function () {
  throw new Error("Method unimplemented");
};

exports.unexpectedCase = function () {
  throw new Error("Unexpected case");
};

exports.assert = function (property) {
  if (!property) {
    throw new Error("Assert failed");
  }
};
