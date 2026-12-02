import type { Request, Response, NextFunction } from "express";
import { eventService } from "./event.service.js";
import AppError from "../../utils/AppError.js";

const createEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const organizer_id = req.user!.id;

    const result = await eventService.createEventIntoDB(
      req.body,
      organizer_id,
    );

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getAllEvents = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const search = req.query.search;
    
    if (search !== undefined && typeof search !== "string") {
  throw new AppError(400, "Validation Error", [
    {
      field: "search",
      message: "Invalid search query",
    },
  ]);
}

    const result = await eventService.getAllEventsFromDB(search);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getSingleEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
  throw new AppError(400, "Validation Error", [
    {
      field: "id",
      message: "Invalid event ID",
    },
  ]);
}

    const result = await eventService.getSingleEventFromDB(id);

    if (!result) {
      throw new AppError(404, "Event not found");
    }

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = Number(req.params.id);
    const organizer_id = req.user!.id;

   if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
  throw new AppError(400, "Validation Error", [
    {
      field: "id",
      message: "Invalid event ID",
    },
  ]);
}

    const result = await eventService.updateEventIntoDB(
      id,
      organizer_id,
      req.user!.role,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = Number(req.params.id);
    const organizer_id = req.user!.id;
    
    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
  throw new AppError(400, "Validation Error", [
    {
      field: "id",
      message: "Invalid event ID",
    },
  ]);
}

    const result = await eventService.deleteEventFromDB(
      id,
      organizer_id,
      req.user!.role,
    );

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};