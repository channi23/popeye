#!/usr/bin/env node
import 'dotenv/config';
import { Command } from 'commander';
import { initCommand } from './commands/init';
import { wikiCommand } from './commands/wiki';
import { loginCommand } from './commands/login';
import { recordCommand } from './commands/record';
import { queryCommand } from './commands/query';
import { diffCommand } from './commands/diff';
import { useCommand } from './commands/use';

const program = new Command();

program
  .name('pd')
  .description('PromptDiff CLI — track which AI prompt generated which code file')
  .version('0.1.0');

initCommand(program);
wikiCommand(program);
loginCommand(program);
recordCommand(program);
queryCommand(program);
diffCommand(program);
useCommand(program);

program.parseAsync(process.argv).catch((err) => {
  console.error(err);
  process.exit(1);
});
