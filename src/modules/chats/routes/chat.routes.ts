import { Router } from "express";
import * as ChatController from "../controllers/chat.controller";
import authGuard from "../../../middlewares/auth.middleware";

const router = Router();

router.post("/", authGuard, ChatController.createRoom); // create room
router.get("/", authGuard, ChatController.listRooms); // list rooms
router.post("/:roomId/members", authGuard, ChatController.addMember); // add member
router.post("/:roomId/messages", authGuard, ChatController.sendMessage); // send message
router.get("/:roomId/messages", authGuard, ChatController.getMessages); // get messages
router.post("/:roomId/mark-read", authGuard, ChatController.markRead); // mark read
router.post("/:roomId/leave", authGuard, ChatController.leaveRoom); // leave room

export default router;
