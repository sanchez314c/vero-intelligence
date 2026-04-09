import { Module } from "@nestjs/common";
import { CollaborationController } from "./collaboration.controller";

@Module({
  controllers: [CollaborationController],
  providers: [],
  exports: [],
})
export class CollaborationModule {}
