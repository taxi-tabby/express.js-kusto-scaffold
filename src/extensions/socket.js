import { join } from 'node:path';
import { writeFileEnsured } from '../utils/fs.js';

export const id = 'socket';
export const label = 'WebSocket routes';
export const dependencies = { '@expressjs-kusto/socket': '^0.1.0' };

const ACTIVATION = `import { socket } from '@expressjs-kusto/socket';
import type { SocketHandlers, SocketRouteOptions } from '@expressjs-kusto/socket';

declare module '@lib/http/routing/expressRouter' {
    interface ExpressRouter {
        WS(handlers: SocketHandlers, options?: SocketRouteOptions): this;
        WS(path: string, handlers: SocketHandlers, options?: SocketRouteOptions): this;
    }
}

export default socket();
`;

const SAMPLE_ROUTE = `import { ExpressRouter } from '@lib/http/routing/expressRouter';

const router = new ExpressRouter();

// ws://localhost:3000/echo — sends every message back.
router.WS({
    open(client) {
        client.send('connected');
    },
    message(client, data) {
        client.send(data);
    },
});

export default router.build();
`;

export async function apply(ctx) {
  await writeFileEnsured(join(ctx.targetDir, 'src/app/extensions/socket.ts'), ACTIVATION);
  await writeFileEnsured(join(ctx.targetDir, 'src/app/routes/echo/route.ts'), SAMPLE_ROUTE);
}
