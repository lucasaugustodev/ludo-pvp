import { Schema, type, MapSchema, ArraySchema } from '@colyseus/schema';
import { LudoPlayerSchema } from './LudoPlayerState.js';

export class LudoState extends Schema {
  @type('string') status: string = 'waiting';
  @type('number') betAmount: number = 0;
  @type('number') rake: number = 0;
  @type('string') currentTurn: string = '';
  @type('number') diceValue: number = 0;
  @type('boolean') diceRolled: boolean = false;
  @type('number') consecutiveSixes: number = 0;
  @type('number') turnTimeRemaining: number = 0;
  @type({ map: LudoPlayerSchema }) players = new MapSchema<LudoPlayerSchema>();
  @type(['string']) turnOrder = new ArraySchema<string>();
  @type('string') winnerId: string = '';
}
