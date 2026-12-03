/**
 * Where the JustLink web app runs. The build writes the real value into dist/config.js:
 * the live app by default, http://localhost:3000 with `build:local`, or JUSTLINK_APP_URL
 * when that is set. It also gives the extension permission for that site only.
 */
export const APP_URL = "https://just-link.vercel.app";
