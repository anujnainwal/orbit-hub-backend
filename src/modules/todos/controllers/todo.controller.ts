import { Request, Response } from "express";
import TodoModel from "../models/Todo.model";
import { responseHelper } from "../../../utils/responseHelper";
import {
  createTodoSchema,
  updateTodoSchema,
} from "../validations/todoValidation";
import mongoose from "mongoose";

// Create Todo
export const createTodo = async (req: Request, res: Response) => {
  try {
    const parsed = createTodoSchema.safeParse(req.body);
    if (!parsed.success)
      return responseHelper.validationError(
        res,
        parsed.error.issues[0].message
      );

    const user = (req as any).user;
    const data: any = parsed.data;

    const todo = await TodoModel.create({
      title: data.title,
      description: data.description,
      deadline: data.deadline ? new Date(data.deadline) : null,
      tags: data.tags || [],
      priority: data.priority || "low",
      owner: user._id,
      visibility: data.visibility || "private",
      sharedWith: data.sharedWith || [],
    });

    return responseHelper.created(res, todo, "Todo created");
  } catch (err) {
    console.error("Create Todo error:", err);
    return responseHelper.serverError(res, "Failed to create todo");
  }
};

// List user's todos (and public/shared when requested)
export const listTodos = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    // optional query: includePublic=true to fetch public todos from others
    const includePublic = req.query.includePublic === "true";

    const or: any[] = [{ owner: user._id }];
    if (includePublic) or.push({ visibility: "public" });

    const todos = await TodoModel.find({ $or: or }).sort({ createdAt: -1 });
    return responseHelper.success(res, todos);
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to list todos");
  }
};

// Get single todo by id
export const getTodo = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return responseHelper.badRequest(res, "Invalid todo id");
    const todo = await TodoModel.findById(id);
    if (!todo) return responseHelper.notFound(res, "Todo not found");
    const user = (req as any).user;
    // Check visibility/ownership
    if (todo.visibility === "private" && !todo.owner.equals(user._id)) {
      return responseHelper.unauthorized(
        res,
        "Not authorized to view this todo"
      );
    }
    if (
      todo.visibility === "shared" &&
      !todo.owner.equals(user._id) &&
      !(todo.sharedWith || []).some((u: any) => u.equals(user._id))
    ) {
      return responseHelper.unauthorized(
        res,
        "Not authorized to view this todo"
      );
    }
    return responseHelper.success(res, todo);
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to get todo");
  }
};

// Update todo
export const updateTodo = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return responseHelper.badRequest(res, "Invalid todo id");
    const parsed = updateTodoSchema.safeParse(req.body);
    if (!parsed.success)
      return responseHelper.validationError(
        res,
        parsed.error.issues[0].message
      );

    const todo = await TodoModel.findById(id);
    if (!todo) return responseHelper.notFound(res, "Todo not found");
    const user = (req as any).user;
    if (!todo.owner.equals(user._id))
      return responseHelper.unauthorized(
        res,
        "Not authorized to update this todo"
      );

    const data: any = parsed.data;
    if (data.title) todo.title = data.title;
    if (typeof data.description !== "undefined")
      todo.description = data.description;
    if (typeof data.deadline !== "undefined")
      todo.deadline = data.deadline ? new Date(data.deadline) : null;
    if (typeof data.tags !== "undefined") todo.tags = data.tags;
    if (typeof data.priority !== "undefined") todo.priority = data.priority;
    if (typeof data.visibility !== "undefined")
      todo.visibility = data.visibility;
    if (typeof data.sharedWith !== "undefined")
      todo.sharedWith = data.sharedWith;
    if (typeof data.completed !== "undefined") todo.completed = data.completed;

    await todo.save();
    return responseHelper.success(res, todo, "Todo updated");
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to update todo");
  }
};

// Delete todo
export const deleteTodo = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return responseHelper.badRequest(res, "Invalid todo id");
    const todo = await TodoModel.findById(id);
    if (!todo) return responseHelper.notFound(res, "Todo not found");
    const user = (req as any).user;
    if (!todo.owner.equals(user._id))
      return responseHelper.unauthorized(
        res,
        "Not authorized to delete this todo"
      );
    await todo.deleteOne();
    return responseHelper.success(res, null, "Todo deleted");
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to delete todo");
  }
};

// Toggle complete
export const toggleComplete = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return responseHelper.badRequest(res, "Invalid todo id");
    const todo = await TodoModel.findById(id);
    if (!todo) return responseHelper.notFound(res, "Todo not found");
    const user = (req as any).user;
    if (!todo.owner.equals(user._id))
      return responseHelper.unauthorized(
        res,
        "Not authorized to modify this todo"
      );
    todo.completed = !todo.completed;
    await todo.save();
    return responseHelper.success(res, todo, "Todo toggled");
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to toggle todo");
  }
};

// Like / Unlike
export const likeTodo = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return responseHelper.badRequest(res, "Invalid todo id");
    const todo = await TodoModel.findById(id);
    if (!todo) return responseHelper.notFound(res, "Todo not found");
    const user = (req as any).user;
    const exists = (todo.likes || []).some((u: any) => u.equals(user._id));
    if (exists) {
      // unlike
      todo.likes = (todo.likes || []).filter((u: any) => !u.equals(user._id));
    } else {
      todo.likes = [...(todo.likes || []), user._id];
    }
    await todo.save();
    return responseHelper.success(res, todo, exists ? "Unliked" : "Liked");
  } catch (err) {
    console.error(err);
    return responseHelper.serverError(res, "Failed to like/unlike todo");
  }
};
