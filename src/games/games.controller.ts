import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { GameService } from '../game/game.service';
import { GameIdParamDto } from '../common/dto/game-id-param.dto';

@Controller('games')
export class GamesController {
  constructor(private readonly gameService: GameService) {}

  @Get(':id')
  async getGame(@Param() params: GameIdParamDto) {
    const game = await this.gameService.getGameDebug(params.id);

    if (!game) {
      throw new NotFoundException('Game not found');
    }

    return game;
  }
}
