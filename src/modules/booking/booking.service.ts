import { pool } from "../../config/db";

const createBookingIntoDB = async (
  payload: {
    event_id: number;
    tickets_booked: number;
  },
  attendee_id: number,
) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Validation Error");
  }

  const { event_id, tickets_booked } = payload;

  if (
    !Number.isInteger(event_id) ||
    event_id <= 0 ||
    event_id > 2147483647 ||
    !Number.isInteger(tickets_booked) ||
    tickets_booked <= 0 ||
    tickets_booked > 2147483647
  ) {
    throw new Error("Validation Error");
  }

  const event = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [event_id],
  );

  if (event.rowCount === 0) {
    throw new Error("event not found");
  }

  const selectedEvent = event.rows[0];

  if (selectedEvent.organizer_id === attendee_id) {
    throw new Error("cannot book own event");
  }

  if (new Date(selectedEvent.date).getTime() <= Date.now()) {
    throw new Error("event already passed");
  }

  if (selectedEvent.available_seats < tickets_booked) {
    throw new Error("insufficient seats");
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
      throw new Error("event not found");
    }

    if (currentEvent.rows[0].organizer_id === attendee_id) {
      throw new Error("cannot book own event");
    }

    if (new Date(currentEvent.rows[0].date).getTime() <= Date.now()) {
      throw new Error("event already passed");
    }

    throw new Error("insufficient seats");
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
        'date', events.date,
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

export const bookingService = {
  createBookingIntoDB,
  getUserBookingsFromDB,
};