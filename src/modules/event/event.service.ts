import { pool } from "../../config/db";

const createEventIntoDB = async (
  payload: {
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number;
  },
  organizer_id: number,
) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = payload;

  const event = await pool.query(
    `
    INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizer_id,
    ],
  );

  return event.rows[0];
};
const getAllEventsFromDB = async (search?: string) => {
  if (search) {
    const events = await pool.query(
      `
      SELECT * FROM events
      WHERE title ILIKE $1 OR description ILIKE $1
      ORDER BY created_at DESC
      `,
      [`%${search}%`],
    );

    return events.rows;
  }

  const events = await pool.query(
    `
    SELECT * FROM events
    ORDER BY created_at DESC
    `,
  );

  return events.rows;
};
const getSingleEventFromDB = async (id: number) => {
  const event = await pool.query(
    `
    SELECT
      events.id,
      events.title,
      events.description,
      events.category,
      events.date,
      events.location,
      events.total_seats,
      events.available_seats,
      events.price,
      events.organizer_id,
      json_build_object(
        'id', users.id,
        'name', users.name,
        'email', users.email
      ) AS organizer,
      events.created_at,
      events.updated_at
    FROM events
    INNER JOIN users ON events.organizer_id = users.id
    WHERE events.id = $1
    `,
    [id],
  );

  return event.rows[0];
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
};