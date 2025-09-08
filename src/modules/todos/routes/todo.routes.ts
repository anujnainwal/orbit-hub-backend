import { Router } from "express";
import {
  createTodo,
  listTodos,
  getTodo,
  updateTodo,
  deleteTodo,
  toggleComplete,
  likeTodo,
} from "../controllers/todo.controller";
import { authGuard } from "../../../middlewares/auth.middleware";

const router = Router();

router.use(authGuard);

router.post("/", createTodo);
router.get("/", listTodos);
router.get("/:id", getTodo);
router.put("/:id", updateTodo);
router.delete("/:id", deleteTodo);
router.post("/:id/toggle", toggleComplete);
router.post("/:id/like", likeTodo);

export default router;
