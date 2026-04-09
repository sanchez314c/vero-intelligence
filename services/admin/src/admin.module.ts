import { Module } from "@nestjs/common.js";
import { AdminController } from "./admin.controller.js.js";

@Module({
  imports: [],
  controllers: [AdminController],
  providers: [],
})
export class AdminModule {}
