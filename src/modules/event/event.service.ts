import { pool } from "../../config/db.js";
import AppError from "../../utils/AppError.js";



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
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError(400, "Validation Error", [
      {
        field: "body",
        message: "Invalid request body",
      },
    ]);
  }

  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = payload;

  const errors: { field: string; message: string }[] = [];

  if (
    typeof title !== "string" ||
    title.trim() === "" ||
    title.length > 255
  ) {
    errors.push({
      field: "title",
      message: "Invalid title",
    });
  }

  if (
    typeof description !== "string" ||
    description.trim() === ""
  ) {
    errors.push({
      field: "description",
      message: "Invalid description",
    });
  }

  if (
    typeof category !== "string" ||
    category.trim() === "" ||
    category.length > 100
  ) {
    errors.push({
      field: "category",
      message: "Invalid category",
    });
  }

  if (
    typeof date !== "string" ||
    date.trim() === "" ||
    Number.isNaN(Date.parse(date))
  ) {
    errors.push({
      field: "date",
      message: "Invalid date",
    });
  }

  if (
    typeof location !== "string" ||
    location.trim() === ""
  ) {
    errors.push({
      field: "location",
      message: "Invalid location",
    });
  }

  if (
    typeof total_seats !== "number" ||
    !Number.isInteger(total_seats) ||
    total_seats <= 0 ||
    total_seats > 2147483647
  ) {
    errors.push({
      field: "total_seats",
      message: "Invalid total seats",
    });
  }

  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > 99999999.99 ||
    Number(price.toFixed(2)) !== price
  ) {
    errors.push({
      field: "price",
      message: "Invalid price",
    });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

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

const updateEventIntoDB = async (
  id: number,
  organizer_id: number,
  role: string,
  payload: {
    title?: string;
    description?: string;
    category?: string;
    date?: string;
    location?: string;
    total_seats?: number;
    price?: number;
  },
) => {
  const event = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [id],
  );

  if (event.rowCount === 0) {
    throw new AppError(404, "event not found");
  }

  if (role !== "organizer" || event.rows[0].organizer_id !== organizer_id) {
  throw new AppError(403, "not the owner");
}

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError(400, "Validation Error", [
      {
        field: "body",
        message: "Invalid request body",
      },
    ]);
  }

  const updatableFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ] as const;

  const fields: string[] = [];
  const values: (string | number)[] = [];
  const errors: { field: string; message: string }[] = [];

  for (const field of updatableFields) {
    const value = payload[field];

    if (value !== undefined) {
      if (field === "total_seats") {
        if (
          typeof value !== "number" ||
          !Number.isInteger(value) ||
          value <= 0 ||
          value > 2147483647
        ) {
          errors.push({
            field,
            message: "Invalid total seats",
          });
          continue;
        }
      } else if (field === "price") {
        if (
          typeof value !== "number" ||
          !Number.isFinite(value) ||
          value < 0 ||
          value > 99999999.99 ||
          Number(value.toFixed(2)) !== value
        ) {
          errors.push({
            field,
            message: "Invalid price",
          });
          continue;
        }
      } else {
        if (typeof value !== "string" || value.trim() === "") {
          errors.push({
            field,
            message: `Invalid ${field}`,
          });
          continue;
        }

        if (field === "date" && Number.isNaN(Date.parse(value))) {
          errors.push({
            field,
            message: "Invalid date",
          });
          continue;
        }

        if (
          (field === "title" && value.length > 255) ||
          (field === "category" && value.length > 100)
        ) {
          errors.push({
            field,
            message: `Invalid ${field}`,
          });
          continue;
        }
      }

      values.push(value);
      fields.push(`${field} = $${values.length}`);
    }
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  if (fields.length === 0) {
    throw new AppError(400, "Validation Error", [
      {
        field: "body",
        message: "No fields provided for update",
      },
    ]);
  }

  if (payload.total_seats !== undefined) {
    const bookings = await pool.query(
      `
      SELECT COALESCE(SUM(tickets_booked), 0) AS sold
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
      `,
      [id],
    );

    const sold = Number(bookings.rows[0].sold);
    const available_seats = payload.total_seats - sold;

    if (available_seats < 0) {
      throw new AppError(
        400,
        "Total seats cannot be lower than tickets already sold",
      );
    }

    values.push(available_seats);
    fields.push(`available_seats = $${values.length}`);
  }

  fields.push("updated_at = NOW()");

  values.push(id);

  const result = await pool.query(
    `
    UPDATE events
    SET ${fields.join(", ")}
    WHERE id = $${values.length}
    RETURNING *
    `,
    values,
  );

  if (result.rowCount === 0) {
    throw new AppError(404, "event not found");
  }

  return result.rows[0];
};

const deleteEventFromDB = async (
  id: number,
  organizer_id: number,
  role: string,
) => {
  const event = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [id],
  );

  if (event.rowCount === 0) {
    throw new AppError(404, "event not found");
  }
  if (role !== "organizer" || event.rows[0].organizer_id !== organizer_id) {
  throw new AppError(403, "not the owner");
}

  const bookings = await pool.query(
    `
    SELECT id FROM bookings
    WHERE event_id = $1 AND status = 'confirmed'
    LIMIT 1
    `,
    [id],
  );

  if (bookings.rows.length > 0) {
    throw new AppError(400, "event has confirmed bookings");
  }

  const result = await pool.query(
    `DELETE FROM events WHERE id = $1`,
    [id],
  );

  if (result.rowCount === 0) {
    throw new AppError(404, "event not found");
  }

  return null;
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB,
};