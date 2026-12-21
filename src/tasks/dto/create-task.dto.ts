import { Transform } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsISO8601,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { trimText } from '../../common/trim-text';
import { TaskPriority, TaskStatus } from '../task.enums';

const calendarDateOrZonedTimestamp = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/;

export class CreateTaskDto {
  @Transform(trimText)
  @IsString()
  @Length(1, 160)
  title!: string;

  @Transform(trimText)
  @IsString()
  @Length(1, 4000)
  description!: string;

  @IsMongoId()
  creatorId!: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @ValidateIf((_, value) => value !== undefined)
  @IsNumber()
  @Min(0)
  @Max(100)
  progress?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @IsMongoId({ each: true })
  @ArrayUnique((id: unknown) => typeof id === 'string' ? id.toLowerCase() : id)
  participantIds?: string[];

  @IsOptional()
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(calendarDateOrZonedTimestamp)
  startDate?: string | null;

  @IsOptional()
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(calendarDateOrZonedTimestamp)
  endDate?: string | null;
}
