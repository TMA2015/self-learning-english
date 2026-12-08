// Compatibility entry for the old 1.18 aggregate audit. Never overwrite its
// historical receipt or implicitly re-run the historical full inventory.
// Use the canonical runner with explicit development selection instead.
import {selectDevelopmentTests,runTests} from "./qa-free-first.mjs";
const names=process.argv.slice(2);
if(!names.length)throw Error("Historical aggregate audit retired. Use pnpm qa:dev <registered-test...> or explicitly pnpm qa:full for historical diagnosis.");
runTests(selectDevelopmentTests(names),"development-explicit");
