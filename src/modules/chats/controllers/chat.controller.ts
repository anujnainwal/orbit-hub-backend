import { Request, Response } from "express";
import ChatRoomModel from "../models/ChatRoom.model";
import ChatMemberModel from "../models/ChatMember.model";
import ChatMessageModel from "../models/ChatMessage.model";
import { responseHelper } from "../../../utils/responseHelper";
import mongoose from "mongoose";

// Create a chat room (one-to-one or group)
export const createRoom = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { memberIds, name, isGroup } = req.body;
    if (!Array.isArray(memberIds) || memberIds.length === 0)
      return responseHelper.validationError(res, "memberIds required");

    // ensure user included
    const unique = Array.from(new Set(memberIds.map((id: string) => id)));
    if (!unique.includes(String(user._id))) unique.push(String(user._id));

    const room = await ChatRoomModel.create({
      name: name || null,
      isGroup: !!isGroup,
      members: unique,
      createdBy: user._id,
    });

    // create ChatMember entries
    await Promise.all(
      unique.map((id: any) =>
        ChatMemberModel.create({
          roomId: room._id,
          userId: id,
          role: String(id) === String(user._id) ? "owner" : "member",
        })
      )
    );

    return responseHelper.created(res, room, "Chat room created");
  } catch (err) {
    console.error("createRoom error", err);
    return responseHelper.serverError(res, "Failed to create room");
  }
};

// List rooms for the logged in user
export const listRooms = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const rooms = await ChatRoomModel.find({ members: user._id }).sort({
      updatedAt: -1,
    });
    return responseHelper.success(res, rooms);
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to list rooms");
  }
};

// Add member to room (group only)
export const addMember = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { userId } = req.body;
    if (!mongoose.Types.ObjectId.isValid(roomId))
      return responseHelper.badRequest(res, "Invalid room id");
    const room = await ChatRoomModel.findById(roomId);
    if (!room) return responseHelper.notFound(res, "Room not found");
    if (!room.isGroup)
      return responseHelper.badRequest(
        res,
        "Cannot add members to one-to-one room"
      );

    if (room.members.some((m: any) => String(m) === String(userId)))
      return responseHelper.badRequest(res, "User already in room");

    room.members.push(userId);
    await room.save();
    await ChatMemberModel.create({ roomId: room._id, userId, role: "member" });
    return responseHelper.success(res, room, "Member added");
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to add member");
  }
};

// Send a message to room
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { roomId } = req.params;
    const { text, attachments } = req.body;
    if (!mongoose.Types.ObjectId.isValid(roomId))
      return responseHelper.badRequest(res, "Invalid room id");
    const room = await ChatRoomModel.findById(roomId);
    if (!room) return responseHelper.notFound(res, "Room not found");
    if (!room.members.some((m: any) => String(m) === String(user._id)))
      return responseHelper.unauthorized(res, "Not a member of the room");

    const message = await ChatMessageModel.create({
      roomId,
      sender: user._id,
      text: text || "",
      attachments: attachments || [],
    });
    // update room updatedAt
    room.updatedAt = new Date();
    await room.save();

    return responseHelper.created(res, message, "Message sent");
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to send message");
  }
};

// Get messages for a room (pagination)
export const getMessages = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { roomId } = req.params;
    const limit = parseInt(String(req.query.limit || "50"), 10);
    const before = req.query.before as string | undefined;
    if (!mongoose.Types.ObjectId.isValid(roomId))
      return responseHelper.badRequest(res, "Invalid room id");
    const room = await ChatRoomModel.findById(roomId);
    if (!room) return responseHelper.notFound(res, "Room not found");
    if (!room.members.some((m: any) => String(m) === String(user._id)))
      return responseHelper.unauthorized(res, "Not a member of the room");

    const query: any = { roomId };
    if (before && mongoose.Types.ObjectId.isValid(before))
      query._id = { $lt: before };
    const messages = await ChatMessageModel.find(query)
      .sort({ createdAt: -1 })
      .limit(limit);
    return responseHelper.success(res, messages);
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to fetch messages");
  }
};

// Mark messages as read by user
export const markRead = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { roomId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(roomId))
      return responseHelper.badRequest(res, "Invalid room id");
    await ChatMessageModel.updateMany(
      { roomId, readBy: { $ne: user._id } },
      { $addToSet: { readBy: user._id } }
    );
    return responseHelper.success(res, null, "Marked as read");
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to mark read");
  }
};

// Leave room
export const leaveRoom = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { roomId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(roomId))
      return responseHelper.badRequest(res, "Invalid room id");
    const room = await ChatRoomModel.findById(roomId);
    if (!room) return responseHelper.notFound(res, "Room not found");
    room.members = room.members.filter(
      (m: any) => String(m) !== String(user._id)
    );
    await room.save();
    await ChatMemberModel.deleteOne({ roomId: room._id, userId: user._id });
    return responseHelper.success(res, null, "Left room");
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to leave room");
  }
};
