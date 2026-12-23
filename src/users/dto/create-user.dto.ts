import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, IsUrl, Length, MaxLength } from 'class-validator';
import { trimText } from '../../common/trim-text';

export class CreateUserDto {
  @Transform(trimText)
  @IsString()
  @Length(1, 120)
  name!: string;

  @Transform(trimText)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @Transform(trimText)
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  photoUrl?: string | null;
}
