import { Module } from '@nestjs/common';
import { AiService } from '../ai/ai.service';
import { GamesController } from '../games/games.controller';
import { GameGateway } from './game.gateway';
import { GameService } from './game.service';

@Module({
  providers: [GameService, GameGateway, AiService],
  controllers: [GamesController],
  exports: [GameService]
})
export class GameModule {}
