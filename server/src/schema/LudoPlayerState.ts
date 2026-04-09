import { Schema, type, ArraySchema } from '@colyseus/schema';

export class LudoPieceSchema extends Schema {
  @type('number') position: number = 0;
}

export class LudoPlayerSchema extends Schema {
  @type('string') id: string = '';
  @type('string') displayName: string = '';
  @type('string') color: string = '';
  @type([LudoPieceSchema]) pieces = new ArraySchema<LudoPieceSchema>();
  @type('boolean') connected: boolean = true;
  @type('number') finishedPieces: number = 0;
  @type('boolean') eliminated: boolean = false;
}
