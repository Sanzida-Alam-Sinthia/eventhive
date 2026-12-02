import { pool } from "../../config/db";
import AppError from "../../utils/AppError";


const createBookingIntoDB = async (
  payload: {
    event_id: number;
    tickets_booked: number;
  },
  attendee_id: number,
) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError(400, "Validation Error", [
      {
        field: "body",
        message: "Invalid request body",
      },
    ]);
  }

  const { event_id, tickets_booked } = payload;

  const errors: { field: string; message: string }[] = [];

  if (
    !Number.isInteger(event_id) ||
    event_id <= 0 ||
    event_id > 2147483647
  ) {
    errors.push({
      field: "event_id",
      message: "Invalid event ID",
    });
  }

  if (
    !Number.isInteger(tickets_booked) ||
    tickets_booked <= 0 ||
    tickets_booked > 2147483647
  ) {
    errors.push({
      field: "tickets_booked",
      message: "Must be at least 1",
    });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const event = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [event_id],
  );

  if (event.rowCount === 0) {
    throw new AppError(404, "event not found");
  }

  const selectedEvent = event.rows[0];

  if (selectedEvent.organizer_id === attendee_id) {
    throw new AppError(403, "cannot book own event");
  }

  if (new Date(selectedEvent.date).getTime() <= Date.now()) {
    throw new AppError(400, "event already passed");
  }

  if (selectedEvent.available_seats < tickets_booked) {
    throw new AppError(400, "insufficient seats");
  }

  const booking = await pool.query(
    `
    WITH updated_event AS (
      UPDATE events
      SET available_seats = available_seats - $1,
          updated_at = NOW()
      WHERE id = $2
        AND available_seats >= $1
        AND date > NOW()
        AND organizer_id <> $3
      RETURNING id, price
    )
    INSERT INTO bookings (
      event_id,
      attendee_id,
      tickets_booked,
      total_price,
      status
    )
    SELECT id, $3, $1, price * $1, 'confirmed'
    FROM updated_event
    RETURNING *
    `,
    [tickets_booked, event_id, attendee_id],
  );

  if (booking.rowCount === 0) {
    const currentEvent = await pool.query(
      `SELECT * FROM events WHERE id = $1`,
      [event_id],
    );

    if (currentEvent.rowCount === 0) {
      throw new AppError(404, "event not found");
    }

    if (currentEvent.rows[0].organizer_id === attendee_id) {
      throw new AppError(403, "cannot book own event");
    }

    if (new Date(currentEvent.rows[0].date).getTime() <= Date.now()) {
      throw new AppError(400, "event already passed");
    }

    throw new AppError(400, "insufficient seats");
  }

  return booking.rows[0];
};

const getUserBookingsFromDB = async (attendee_id: number) => {
  const bookings = await pool.query(
    `
    SELECT
      bookings.id,
      json_build_object(
        'id', events.id,
        'title', events.title,
       'date', TO_CHAR(events.date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
        'location', events.location
      ) AS event,
      bookings.tickets_booked,
      bookings.total_price,
      bookings.status,
      bookings.created_at
    FROM bookings
    INNER JOIN events ON bookings.event_id = events.id
    WHERE bookings.attendee_id = $1
    ORDER BY bookings.created_at DESC
    `,
    [attendee_id],
  );

  return bookings.rows;
};

const cancelBookingFromDB = async (
  id: number,
  attendee_id: number,
) => {
  const booking = await pool.query(
    `
    SELECT bookings.*, events.date AS event_date
    FROM bookings
    INNER JOIN events ON bookings.event_id = events.id
    WHERE bookings.id = $1
    `,
    [id],
  );

  if (booking.rowCount === 0) {
    throw new AppError(404, "booking not found");
  }

  const selectedBooking = booking.rows[0];

  if (selectedBooking.attendee_id !== attendee_id) {
    throw new AppError(403, "booking belongs to another user");
  }

  if (selectedBooking.status === "cancelled") {
    throw new AppError(409, "already cancelled");
  }

  if (new Date(selectedBooking.event_date).getTime() <= Date.now()) {
    throw new AppError(400, "event already passed");
  }

  const result = await pool.query(
    `
    WITH cancelled_booking AS (
      UPDATE bookings
      SET status = 'cancelled',
          updated_at = NOW()
      WHERE id = $1
        AND attendee_id = $2
        AND status = 'confirmed'
        AND EXISTS (
          SELECT 1 FROM events
          WHERE events.id = bookings.event_id
            AND events.date > NOW()
        )
      RETURNING *
    ),
    updated_event AS (
      UPDATE events
      SET available_seats = available_seats + cancelled_booking.tickets_booked,
          updated_at = NOW()
      FROM cancelled_booking
      WHERE events.id = cancelled_booking.event_id
      RETURNING events.id
    )
    SELECT cancelled_booking.*
    FROM cancelled_booking
    INNER JOIN updated_event
      ON cancelled_booking.event_id = updated_event.id
    `,
    [id, attendee_id],
  );

  if (result.rowCount === 0) {
    const currentBooking = await pool.query(
      `
      SELECT bookings.*, events.date AS event_date
      FROM bookings
      INNER JOIN events ON bookings.event_id = events.id
      WHERE bookings.id = $1
      `,
      [id],
    );

    if (currentBooking.rowCount === 0) {
      throw new AppError(404, "booking not found");
    }

    if (currentBooking.rows[0].attendee_id !== attendee_id) {
      throw new AppError(403, "booking belongs to another user");
    }

    if (currentBooking.rows[0].status === "cancelled") {
      throw new AppError(409, "already cancelled");
    }

    if (new Date(currentBooking.rows[0].event_date).getTime() <= Date.now()) {
      throw new AppError(400, "event already passed");
    }

    throw new AppError(500, "Internal Server Error");
  }

  return result.rows[0];
};

export const bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
  cancelBookingFromDB,
};