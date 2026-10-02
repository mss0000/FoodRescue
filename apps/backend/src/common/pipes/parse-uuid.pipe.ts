// Thin re-export point in case you want a project-specific error message later.
// Usage: @Param('id', ParseUUIDPipeCustom) id: string
import { ParseUUIDPipe } from '@nestjs/common';

export const ParseUUIDPipeCustom = new ParseUUIDPipe({ version: '4' });
