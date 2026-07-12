import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MinLength,
} from 'class-validator';
import { IsNotPastDate } from '../../common/decorators/is-not-past-date.decorator';

export class CreateBookingDto {
  @ApiProperty({ example: 'John Smith' })
  @IsString()
  @MinLength(2)
  customerName: string;

  @ApiProperty({ example: 'john.smith@example.com' })
  @IsEmail()
  customerEmail: string;

  @ApiProperty({ example: '+15551234567' })
  @IsString()
  @Matches(/^\+?[0-9\s\-()]{7,20}$/, {
    message: 'customerPhone must be a valid phone number',
  })
  customerPhone: string;

  @ApiProperty({ example: 'b6f1f1a0-1234-4a5b-9abc-000000000000' })
  @IsUUID()
  serviceId: string;

  @ApiProperty({ example: '2026-08-15', description: 'Format: YYYY-MM-DD' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'bookingDate must be in YYYY-MM-DD format',
  })
  @IsNotPastDate({ message: 'bookingDate cannot be in the past' })
  bookingDate: string;

  @ApiProperty({ example: '14:30', description: 'Format: HH:mm (24h)' })
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
    message: 'bookingTime must be in HH:mm 24-hour format',
  })
  bookingTime: string;

  @ApiProperty({ required: false, example: 'Please call before arriving.' })
  @IsOptional()
  @IsString()
  notes?: string;
}
