import { type Request, type Response } from "express";
import { authService } from "./auth.service";

const signupUser = async (req: Request, res: Response) => {
    try{
        const result = await authService.signupUserIntoDB(req.body);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result,
    });
    }
    catch(error){
    console.log(error);
    res.status(501).json({
    success: false,
    message: "Signup is not successful",
  });
    }
  
};

const loginUser = async (req: Request, res: Response) => {
  try {
    const result = await authService.loginUserIntoDB(req.body);

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } 
  catch (error) {
    if (
      error instanceof Error &&
      error.message === "Invalid credentials!!"
    ) {
      res.status(401).json({
        success: false,
        message: error?.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const authController = {
  signupUser,
  loginUser,
};