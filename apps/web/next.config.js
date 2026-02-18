import { resolve, dirname } from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));
const lib0Dir = dirname(require.resolve("lib0/package.json"));

/**
 * lib0 pre-creates Error objects at module init time (e.g. `error.create('Unexpected end of array')`).
 * Next.js dev overlay intercepts these as runtime errors even though they're never thrown.
 * Forcing webpack to use the CJS dist builds avoids this false positive.
 */
const lib0Modules = [
  "array",
  "binary",
  "broadcastchannel",
  "buffer",
  "decoding",
  "encoding",
  "environment",
  "error",
  "function",
  "indexeddb",
  "isomorphic",
  "iterator",
  "logging",
  "map",
  "math",
  "mutex",
  "number",
  "object",
  "observable",
  "promise",
  "random",
  "set",
  "string",
  "time",
  "url",
];

const lib0Aliases = Object.fromEntries(
  lib0Modules.map((mod) => [`lib0/${mod}`, resolve(lib0Dir, `dist/${mod}.cjs`)]),
);

// Path to our custom shim that replaces lib0/error without calling `new Error()` at init time
const errorShimPath = resolve(__dirname, "lib", "lib0-error-shim.cjs");

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@repo/shared", "@repo/ui"],
  webpack: (config, { webpack: wp }) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      ...lib0Aliases,
    };

    // Replace ALL lib0 error modules (including internal hashed chunks like error-0c1f634f.cjs)
    // with our shim that uses Object.create(Error.prototype) instead of new Error()
    config.plugins.push(
      new wp.NormalModuleReplacementPlugin(/lib0[/\\]dist[/\\]error.*\.cjs$/, errorShimPath),
    );

    return config;
  },
};

export default nextConfig;
