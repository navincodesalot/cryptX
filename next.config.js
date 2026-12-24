/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */

/** @type {import("next").NextConfig} */
const config = {
  rewrites() {
    return [
      { source: "/log", destination: "/api/log" },
      { source: "/logs", destination: "/api/logs" },
    ];
  },
};

export default config;
