import { Request, Response } from "express";
import { discoverUsersService } from "../services/user.service";
import { discoverUsersQuerySchema } from "../validators/user.validator";

export const discoverUsers = async (req: Request, res: Response) => {
  try {
    // 1. Validate query parameters
    const validation = discoverUsersQuerySchema.safeParse(req.query);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid search filters",
        errors: validation.error.flatten(),
      });
      return;
    }

    // 2. Get logged-in user's ID
    const currentUserId = req.user!.userId;

    // 3. Fetch matching students
    const result = await discoverUsersService(
      currentUserId,
      validation.data
    );

    // 4. Send response
    res.status(200).json({
      success: true,
      data: result.users,
      pagination: result.pagination,
    });

  } catch (error) {
    console.error("Discover users error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};