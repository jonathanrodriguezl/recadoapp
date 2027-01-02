import * as migration_20261231_211538 from './20261231_211538';
import * as migration_20261231_213452 from './20261231_213452';
import * as migration_20261231_231641 from './20261231_231641';
import * as migration_20261231_233902 from './20261231_233902';
import * as migration_20270101_004328 from './20270101_004328';
import * as migration_20270101_192413 from './20270101_192413';
import * as migration_20270102_053847 from './20270102_053847';
import * as migration_20270102_061121 from './20270102_061121';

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
    name: '20261231_231641',
  },
  {
    up: migration_20261231_233902.up,
    down: migration_20261231_233902.down,
    name: '20261231_233902',
  },
  {
    up: migration_20270101_004328.up,
    down: migration_20270101_004328.down,
    name: '20270101_004328',
  },
  {
    up: migration_20270101_192413.up,
    down: migration_20270101_192413.down,
    name: '20270101_192413',
  },
  {
    up: migration_20270102_053847.up,
    down: migration_20270102_053847.down,
    name: '20270102_053847',
  },
  {
    up: migration_20270102_061121.up,
    down: migration_20270102_061121.down,
    name: '20270102_061121'
  },
];
