import { type Request, type Response } from "express";

const signupUser = async (req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    message: "Signup not implemented yet",
  });
};

const loginUser = async (req: Request, res: Response) => {
  res.status(501).json({
    success: false,
    message: "Login not implemented yet",
  });
};

export const authController = {
  signupUser,
  loginUser,
};