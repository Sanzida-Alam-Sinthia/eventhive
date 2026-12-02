import bcrypt from "bcrypt";
import { pool } from "../../config/db.js";
import jwt from "jsonwebtoken";
import config from "../../config/env.js";
import AppError from "../../utils/AppError.js";

const signupUserIntoDB = async (payload: {
  name: string;
  email: string;
  password: string;
  role?: string;
}) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError(400, "Validation Error", [
      {
        field: "body",
        message: "Invalid request body",
      },
    ]);
  }

  const { name, email, password, role = "attendee" } = payload;

  const errors: { field: string; message: string }[] = [];

  if (
    typeof name !== "string" ||
    name.trim() === "" ||
    name.length > 255
  ) {
    errors.push({
      field: "name",
      message: "Invalid name",
    });
  }

  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 255
  ) {
    errors.push({
      field: "email",
      message: "Invalid email address",
    });
  }

  if (
    typeof password !== "string" ||
    password.trim() === "" ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    errors.push({
      field: "password",
      message: "Invalid password",
    });
  }

  if (role !== "attendee" && role !== "organizer") {
    errors.push({
      field: "role",
      message: "Role must be attendee or organizer",
    });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await pool.query(
    `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (email) DO NOTHING
    RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, hashedPassword, role],
  );

  if (user.rowCount === 0) {
    throw new AppError(409, "email already registered");
  }

  return user.rows[0];
};
const loginUserIntoDB = async (payload: {
  email: string;
  password: string;
}) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError(400, "Validation Error", [
      {
        field: "body",
        message: "Invalid request body",
      },
    ]);
  }

  const { email, password } = payload;

  const errors: { field: string; message: string }[] = [];

  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 255
  ) {
    errors.push({
      field: "email",
      message: "Invalid email address",
    });
  }

  if (
    typeof password !== "string" ||
    password.trim() === "" ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    errors.push({
      field: "password",
      message: "Invalid password",
    });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
    `,
    [email],
  );

  if (user.rowCount === 0) {
    throw new AppError(401, "Invalid credentials!!");
  }

  const matchPassword = await bcrypt.compare(
    password,
    user.rows[0].password,
  );

  if (!matchPassword) {
    throw new AppError(401, "Invalid credentials!!");
  }

  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role,
  };

  const accessToken = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as NonNullable<
      jwt.SignOptions["expiresIn"]
    >,
  });

  return {
    token: accessToken,
    user: {
      id: user.rows[0].id,
      name: user.rows[0].name,
      email: user.rows[0].email,
      role: user.rows[0].role,
    },
  };
};

export const authService = {
  signupUserIntoDB,
  loginUserIntoDB,
};