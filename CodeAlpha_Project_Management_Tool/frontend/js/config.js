/**
 * Single API Configuration File
 * -----------------------------
 * Replace PRODUCTION_API_URL with your deployed backend URL (e.g., on Render)
 * before deploying the frontend to Vercel or Netlify.
 */
(function (global) {
  const PRODUCTION_API_URL = " https://codealpha-project-management-tool-5alg.onrender.com/api";
  const LOCAL_DEV_API_URL = "http://127.0.0.1:5003/api";

  const isLocalHost = ["localhost", "127.0.0.1"].includes(global.location.hostname);
  const customApiUrl = global.localStorage ? global.localStorage.getItem("PM_API_URL") : null;

  global.APP_CONFIG = {
    API_BASE_URL: customApiUrl || (isLocalHost ? LOCAL_DEV_API_URL : PRODUCTION_API_URL),
    PRODUCTION_API_URL,
  };
})(window);
