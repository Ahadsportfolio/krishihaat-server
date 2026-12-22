declare global {
  namespace Express {
    interface Request {
      user?: {
        email: string;
        role: string;
        name: string;
        id: string;
      };
    }
  }
}

export {};
