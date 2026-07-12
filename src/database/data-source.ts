import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { User } from '../auth/entities/user.entity';
import { Service } from '../services/entities/service.entity';
import { Booking } from '../bookings/entities/booking.entity';

dotenv.config();

const isPostgres = (process.env.DB_TYPE || 'sqlite') === 'postgres';

export const AppDataSource = new DataSource(
  isPostgres
    ? {
        type: 'postgres',
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        username: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_NAME || 'en2h_booking',
        entities: [User, Service, Booking],
        migrations: ['src/database/migrations/*.ts'],
        synchronize: false,
        logging: true,
      }
    : {
        type: 'sqlite',
        database: process.env.DB_NAME || 'data/booking-platform.sqlite',
        entities: [User, Service, Booking],
        migrations: ['src/database/migrations/*.ts'],
        synchronize: false,
        logging: true,
      },
);
