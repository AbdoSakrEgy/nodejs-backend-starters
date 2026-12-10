import { ArgumentMetadata, PipeTransform, UnprocessableEntityException } from '@nestjs/common';
import type { ZodType } from 'zod';

export class SchemaPipe implements PipeTransform {
  constructor(private readonly schema: ZodType) {}
  transform(input: unknown, metadata: ArgumentMetadata) {
    const result = this.schema.safeParse(input);
    if (result.success) return result.data;
    throw new UnprocessableEntityException({
      message: 'Validation failed',
      errors: result.error.issues.map(issue => ({
        source: metadata.type === 'param' ? 'params' : metadata.type,
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }
}
