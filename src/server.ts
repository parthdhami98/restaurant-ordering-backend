import "dotenv/config";
import http from "http";
import app from "./app";
import { config } from "./config/env";
import { connectDB } from "./config/db";
import { initSocket } from "./sockets";
import { seedMenu } from "./utils/seed";
import { logger } from "./utils/logger";

const server = http.createServer(app);

initSocket(server);

connectDB()
  .then(() => seedMenu())
  .catch((err) => {
    logger.error("Startup failed", { error: err });
    process.exit(1);
  });

server.listen(config.port, () => {
  logger.info("Server listening", { port: config.port });
});
