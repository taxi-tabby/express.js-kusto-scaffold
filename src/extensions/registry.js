import * as react from './react.js';
import * as socket from './socket.js';
import * as schedule from './schedule.js';
import * as queue from './queue.js';
import * as rateLimit from './rateLimit.js';
import * as metrics from './metrics.js';

// To add an extension: import its module and add it here. Each has
//   id            also its command line flag, --<id>
//   label         shown in the prompt and the help text
//   apply(ctx)    writes its files
//   dependencies  packages to add, with the range used if the npm registry is unreachable
//                 (React has none: the template already lists its packages)
//   supportsNode  optional, whether it runs on a Node.js major version
export const extensions = [react, socket, schedule, queue, rateLimit, metrics];

export function getExtension(id) {
  return extensions.find((e) => e.id === id);
}
