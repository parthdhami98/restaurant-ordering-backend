import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { config } from "../config/env";
import { logger } from "../utils/logger";

let io: Server | undefined;

export function initSocket(server: HttpServer): Server {
  if (io) {
    return io;
  }

  io = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const allowed =
          config.corsOrigins.includes("*") || config.corsOrigins.includes(origin);
        callback(null, allowed ? origin : false);
      },
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    logger.info("Client connected", { socketId: socket.id });

    socket.on("join_order_room", (orderId: string) => {
      if (orderId) {
        socket.join(orderId);
        logger.info("Client joined order room", { socketId: socket.id, orderId });
      }
    });

    socket.on("disconnect", () => {
      logger.info("Client disconnected", { socketId: socket.id });
    });
  });

  return io;
}

export function getIO(): Server {
  if (!io) throw new Error("Socket.io not initialized. Call initSocket(server) first.");
  return io;
}
