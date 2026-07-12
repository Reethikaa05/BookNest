import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, In } from 'typeorm';
import { Booking } from './entities/booking.entity';
import { Service } from '../services/entities/service.entity';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { QueryBookingDto } from './dto/query-booking.dto';
import { BookingStatus } from './enums/booking-status.enum';
import { PaginatedResult } from '../common/dto/pagination-query.dto';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingRepository: Repository<Booking>,
    @InjectRepository(Service)
    private readonly serviceRepository: Repository<Service>,
  ) {}

  async create(dto: CreateBookingDto): Promise<Booking> {
    // Rule: booking must belong to an existing (and active) service
    const service = await this.serviceRepository.findOne({
      where: { id: dto.serviceId },
    });
    if (!service) {
      throw new NotFoundException(
        `Service with id "${dto.serviceId}" does not exist`,
      );
    }
    if (!service.isActive) {
      throw new BadRequestException(
        'This service is not currently active and cannot be booked',
      );
    }

    // Rule: prevent duplicate bookings for same service, date & time
    // (only PENDING/CONFIRMED bookings block the slot; cancelled ones don't)
    const duplicate = await this.bookingRepository.findOne({
      where: {
        serviceId: dto.serviceId,
        bookingDate: dto.bookingDate,
        bookingTime: dto.bookingTime,
        status: In([BookingStatus.PENDING, BookingStatus.CONFIRMED]),
      },
    });
    if (duplicate) {
      throw new ConflictException(
        'This time slot is already booked for the selected service',
      );
    }

    const booking = this.bookingRepository.create({
      ...dto,
      status: BookingStatus.PENDING,
    });
    return this.bookingRepository.save(booking);
  }

  async findAll(query: QueryBookingDto): Promise<PaginatedResult<Booking>> {
    const { page, limit, status, search, serviceId } = query;

    const where: Record<string, any> = {};
    if (status) where.status = status;
    if (serviceId) where.serviceId = serviceId;

    const [items, totalItems] = await this.bookingRepository.findAndCount({
      where: search
        ? [
            { ...where, customerName: ILike(`%${search}%`) },
            { ...where, customerEmail: ILike(`%${search}%`) },
            { ...where, customerPhone: ILike(`%${search}%`) },
          ]
        : where,
      relations: ['service'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items,
      meta: {
        totalItems,
        itemCount: items.length,
        itemsPerPage: limit,
        totalPages: Math.ceil(totalItems / limit) || 1,
        currentPage: page,
      },
    };
  }

  async findOne(id: string): Promise<Booking> {
    const booking = await this.bookingRepository.findOne({
      where: { id },
      relations: ['service'],
    });
    if (!booking) {
      throw new NotFoundException(`Booking with id "${id}" not found`);
    }
    return booking;
  }

  async updateStatus(
    id: string,
    dto: UpdateBookingStatusDto,
  ): Promise<Booking> {
    const booking = await this.findOne(id);

    // Rule: cancelled bookings cannot be marked as completed (or anything else)
    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException(
        'Cancelled bookings cannot change status',
      );
    }

    // Rule: completed bookings are terminal
    if (booking.status === BookingStatus.COMPLETED) {
      throw new BadRequestException(
        'Completed bookings cannot change status',
      );
    }

    booking.status = dto.status;
    return this.bookingRepository.save(booking);
  }

  async cancel(id: string): Promise<Booking> {
    const booking = await this.findOne(id);

    if (booking.status === BookingStatus.COMPLETED) {
      throw new BadRequestException('Completed bookings cannot be cancelled');
    }
    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('Booking is already cancelled');
    }

    booking.status = BookingStatus.CANCELLED;
    return this.bookingRepository.save(booking);
  }
}
