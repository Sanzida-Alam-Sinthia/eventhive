import type { Request, Response } from "express";
import { eventService } from "./event.service";

const createEvent = async (req: Request, res: Response) => {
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
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
const getAllEvents = async (req: Request, res: Response) => {
  try {
    const search = req.query.search as string | undefined;

    const result = await eventService.getAllEventsFromDB(search);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
const getSingleEvent = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const result = await eventService.getSingleEventFromDB(id);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
const updateEvent = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const organizer_id = req.user!.id;

    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const result = await eventService.updateEventIntoDB(
      id,
      organizer_id,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error) {
    const message = (error as Error)?.message || "";

    if (message === "event not found") {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    if (message === "not the owner") {
      return res.status(403).json({
        success: false,
        message,
      });
    }

    if (
      message === "Validation Error" ||
      message.startsWith("Invalid ") ||
      message === "No fields provided for update" ||
      message === "Total seats cannot be lower than tickets already sold"
    ) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
const deleteEvent = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const organizer_id = req.user!.id;

    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const result = await eventService.deleteEventFromDB(
      id,
      organizer_id,
    );

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: result,
    });
  } catch (error) {
    const message = (error as Error)?.message || "";

    if (message === "event not found") {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    if (message === "not the owner") {
      return res.status(403).json({
        success: false,
        message,
      });
    }

    if (message === "event has confirmed bookings") {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};