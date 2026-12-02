import type { Request, Response, NextFunction } from "express";
import { bookingService } from "./booking.service";
import AppError from "../../utils/AppError";

const createBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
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
    next(error);
  }
};

const getUserBookings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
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
    next(error);
  }
};

const cancelBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = Number(req.params.id);
    const attendee_id = req.user!.id;
    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
  throw new AppError(400, "Validation Error", [
    {
      field: "id",
      message: "invalid id",
    },
  ]);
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
    next(error);
  }
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};