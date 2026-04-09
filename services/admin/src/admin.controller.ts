import { Controller, Get } from "@nestjs/common.js";

@Controller()
export class AdminController {
  @Get("health")
  health(): { status: string; service: string; timestamp: string } {
    return {
      status: "healthy",
      service: "admin",
      timestamp: new Date().toISOString(),
    };
  }

  @Get()
  getRoot(): { message: string; version: string } {
    return {
      message: "Vero Intelligence Admin Service",
      version: "0.0.1",
    };
  }
}
