import { Module } from '@nestjs/common';
import { AiService } from '../ai/ai.service';
import { GameGateway } from './game.gateway';
import { GameService } from './game.service';

@Module({
  providers: [GameService, GameGateway, AiService],
  exports: [GameService]
})
export class GameModule {}
