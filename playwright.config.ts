import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const port=3104;
const url=`http://127.0.0.1:${port}`;
const localChrome=process.env.PLAYWRIGHT_CHANNEL;
const localCourseUrl=process.env.ACADEMY_TEST_LOCAL_URL;
const fullCourse=Boolean(localCourseUrl)||existsSync("course-data/manifest.json");

export default defineConfig({
  testDir:"./tests",
  fullyParallel:true,
  workers:2,
  timeout:45_000,
  grep:fullCourse?/parcours complet/:undefined,
  use: {baseURL:localCourseUrl??url,channel:localChrome,trace:"retain-on-failure",reducedMotion:"reduce"},
  webServer: localCourseUrl?undefined:{
    command:`npm run start -- --port ${port}`,
    url:url+"/fr",
    timeout:90_000,
    reuseExistingServer:false,
    env:{ACADEMY_PRIVATE:"0"},
  },
});
