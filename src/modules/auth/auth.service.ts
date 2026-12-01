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
  const { name, email, password, role = "attendee" } = payload;

 
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await pool.query(
    `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, hashedPassword, role],
  );

  return user.rows[0];
};
const loginUserIntoDB = async (payload: {
  email: string;
  password: string;
}) => {
    const { email, password } = payload;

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