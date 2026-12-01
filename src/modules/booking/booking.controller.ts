import type { Request, Response } from "express";
import { bookingService } from "./booking.service";


const createBooking = async (req: Request, res: Response) => {
  try {
    const attendee_id = req.user!.id;

    const result = await bookingService.createBookingIntoDB(
      req.body,
      attendee_id,
    );

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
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

    if (message === "cannot book own event") {
      return res.status(403).json({
        success: false,
        message,
      });
    }

    if (
      message === "Validation Error" ||
      message === "event already passed" ||
      message === "insufficient seats"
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
const getUserBookings = async (req: Request, res: Response) => {
  try {
    const attendee_id = req.user!.id;

    const result = await bookingService.getUserBookingsFromDB(
      attendee_id,
    );

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
const cancelBooking = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const attendee_id = req.user!.id;

    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
      return res.status(400).json({
        success: false,
        message: "invalid id",
      });
    }

    const result = await bookingService.cancelBookingFromDB(
      id,
      attendee_id,
    );

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error) {
    const message = (error as Error)?.message || "";

    if (message === "booking not found") {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    if (message === "booking belongs to another user") {
      return res.status(403).json({
        success: false,
        message,
      });
    }

    if (message === "already cancelled") {
      return res.status(409).json({
        success: false,
        message,
      });
    }

    if (message === "event already passed") {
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

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};