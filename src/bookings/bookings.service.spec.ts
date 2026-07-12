import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { Booking } from './entities/booking.entity';
import { Service } from '../services/entities/service.entity';
import { BookingStatus } from './enums/booking-status.enum';

const mockBookingRepo = () => ({
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  findAndCount: jest.fn(),
});

const mockServiceRepo = () => ({
  findOne: jest.fn(),
});

describe('BookingsService', () => {
  let service: BookingsService;
  let bookingRepo: ReturnType<typeof mockBookingRepo>;
  let serviceRepo: ReturnType<typeof mockServiceRepo>;

  const activeService: Service = {
    id: 'service-1',
    title: 'Haircut',
    description: 'desc',
    duration: 30,
    price: 20,
    isActive: true,
    bookings: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: getRepositoryToken(Booking), useFactory: mockBookingRepo },
        { provide: getRepositoryToken(Service), useFactory: mockServiceRepo },
      ],
    }).compile();

    service = module.get(BookingsService);
    bookingRepo = module.get(getRepositoryToken(Booking));
    serviceRepo = module.get(getRepositoryToken(Service));
  });

  describe('create', () => {
    const dto = {
      customerName: 'John Doe',
      customerEmail: 'john@example.com',
      customerPhone: '+15551234567',
      serviceId: 'service-1',
      bookingDate: '2030-01-01',
      bookingTime: '10:00',
    };

    it('throws NotFoundException if service does not exist', async () => {
      serviceRepo.findOne.mockResolvedValue(null);
      await expect(service.create(dto as any)).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException if service is inactive', async () => {
      serviceRepo.findOne.mockResolvedValue({ ...activeService, isActive: false });
      await expect(service.create(dto as any)).rejects.toThrow(BadRequestException);
    });

    it('throws ConflictException on duplicate slot', async () => {
      serviceRepo.findOne.mockResolvedValue(activeService);
      bookingRepo.findOne.mockResolvedValueOnce({ id: 'existing' });
      await expect(service.create(dto as any)).rejects.toThrow(ConflictException);
    });

    it('creates a booking successfully with PENDING status', async () => {
      serviceRepo.findOne.mockResolvedValue(activeService);
      bookingRepo.findOne.mockResolvedValue(null);
      bookingRepo.create.mockImplementation((v) => v);
      bookingRepo.save.mockImplementation((v) => Promise.resolve(v));

      const result = await service.create(dto as any);
      expect(result.status).toBe(BookingStatus.PENDING);
      expect(bookingRepo.save).toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('throws BadRequestException when trying to complete a cancelled booking', async () => {
      bookingRepo.findOne.mockResolvedValue({
        id: 'b1',
        status: BookingStatus.CANCELLED,
      });

      await expect(
        service.updateStatus('b1', { status: BookingStatus.COMPLETED } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('allows PENDING -> CONFIRMED transition', async () => {
      const booking = { id: 'b1', status: BookingStatus.PENDING };
      bookingRepo.findOne.mockResolvedValue(booking);
      bookingRepo.save.mockImplementation((v) => Promise.resolve(v));

      const result = await service.updateStatus('b1', {
        status: BookingStatus.CONFIRMED,
      } as any);
      expect(result.status).toBe(BookingStatus.CONFIRMED);
    });
  });

  describe('cancel', () => {
    it('throws BadRequestException when cancelling a completed booking', async () => {
      bookingRepo.findOne.mockResolvedValue({
        id: 'b1',
        status: BookingStatus.COMPLETED,
      });
      await expect(service.cancel('b1')).rejects.toThrow(BadRequestException);
    });

    it('cancels a pending booking successfully', async () => {
      const booking = { id: 'b1', status: BookingStatus.PENDING };
      bookingRepo.findOne.mockResolvedValue(booking);
      bookingRepo.save.mockImplementation((v) => Promise.resolve(v));

      const result = await service.cancel('b1');
      expect(result.status).toBe(BookingStatus.CANCELLED);
    });
  });
});
