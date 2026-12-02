type ValidationError = {
  field: string;
  message: string;
};

class AppError extends Error {
  public statusCode: number;
  public errors: ValidationError[] | undefined;

  constructor(
    statusCode: number,
    message: string,
    errors?: ValidationError[],
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export default AppError;