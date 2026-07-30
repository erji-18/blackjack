import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { GameService } from './game.service';
import { GameView } from './game.types';

interface NewGameBody {
  /** Optional deterministic shuffle seed — used by the e2e test. */
  seed?: number;
}

@Controller('game')
export class GameController {
  constructor(private readonly games: GameService) {}

  @Post()
  create(@Body() body: NewGameBody = {}): GameView {
    let seed: number | undefined;
    if (body?.seed !== undefined && body.seed !== null) {
      seed = Number(body.seed);
      if (!Number.isFinite(seed)) {
        throw new BadRequestException('seed must be a number');
      }
    }
    return this.games.create(seed);
  }

  @Get(':id')
  get(@Param('id') id: string): GameView {
    return this.games.get(id);
  }

  @Post(':id/hit')
  hit(@Param('id') id: string): GameView {
    return this.games.hit(id);
  }

  @Post(':id/stand')
  stand(@Param('id') id: string): GameView {
    return this.games.stand(id);
  }
}
