import { Router } from "express";
import auth from "../../middleware/auth.middleware.js";
import { eventController } from "./event.controller.js";


const router = Router();

router.post("/", auth("organizer"), eventController.createEvent);

export const eventRoute = router;