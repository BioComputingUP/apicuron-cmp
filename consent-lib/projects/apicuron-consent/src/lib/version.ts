/**
 * Range of CMP API versions (`apiVersion` from `GET <api-url>version`) this
 * library works with. Raise the lower bound when the library starts using a
 * newly added endpoint; widen the range when it supports a new major API.
 * scripts/build.js copies it into the widget's manifest.json.
 */
export const API_COMPAT = '^1.0.0';
