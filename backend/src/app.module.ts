import { Controller, Get, Module } from '@nestjs/common';
import { GameController } from './game/game.controller';
import { GameService } from './game/game.service';

@Controller('health')
export class HealthController {
  @Get()
  check(): { status: string } {
    return { status: 'ok' };
  }
}

@Module({
  controllers: [HealthController, GameController],
  providers: [GameService],
})
export class AppModule {}
