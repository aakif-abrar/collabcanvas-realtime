import { createServer } from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { registerSocketHandlers } from "./sockets/handlers.js";
import { setIo } from "./sockets/io.js";

const app = createApp();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: env.clientOrigin, credentials: true },
});

setIo(io);
registerSocketHandlers(io);

httpServer.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`CollabCanvas server listening on port ${env.port}`);
});
