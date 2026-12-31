import * as migration_20261231_211538 from './20261231_211538';
import * as migration_20261231_213452 from './20261231_213452';
import * as migration_20261231_231641 from './20261231_231641';

export const migrations = [
  {
    up: migration_20261231_211538.up,
    down: migration_20261231_211538.down,
    name: '20261231_211538',
  },
  {
    up: migration_20261231_213452.up,
    down: migration_20261231_213452.down,
    name: '20261231_213452',
  },
  {
    up: migration_20261231_231641.up,
    down: migration_20261231_231641.down,
    name: '20261231_231641'
  },
];
