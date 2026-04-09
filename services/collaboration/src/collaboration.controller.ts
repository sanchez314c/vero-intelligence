import { Controller, Get } from "@nestjs/common";

@Controller()
export class CollaborationController {
  @Get("health")
  health() {
    return { status: "ok", service: "collaboration" };
  }
}
