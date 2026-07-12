import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Booking Platform API (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;
  let serviceId: string;
  let bookingId: string;

  const testUser = {
    name: 'Test User',
    email: `test${Date.now()}@example.com`,
    password: 'TestPass123!',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers a new user', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send(testUser)
      .expect(201);
    accessToken = res.body.data.accessToken;
    expect(accessToken).toBeDefined();
  });

  it('creates a service (authenticated)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Test Service',
        description: 'A service created during e2e tests',
        duration: 30,
        price: 10,
      })
      .expect(201);
    serviceId = res.body.data.id;
    expect(serviceId).toBeDefined();
  });

  it('rejects service creation without auth', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/services')
      .send({ title: 'x', description: 'xxxxx', duration: 10, price: 5 })
      .expect(401);
  });

  it('creates a booking without auth', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 5);
    const dateStr = futureDate.toISOString().slice(0, 10);

    const res = await request(app.getHttpServer())
      .post('/api/v1/bookings')
      .send({
        customerName: 'E2E Tester',
        customerEmail: 'e2e@example.com',
        customerPhone: '+15551112222',
        serviceId,
        bookingDate: dateStr,
        bookingTime: '11:00',
      })
      .expect(201);
    bookingId = res.body.data.id;
    expect(res.body.data.status).toBe('PENDING');
  });

  it('rejects booking with a past date', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/bookings')
      .send({
        customerName: 'E2E Tester',
        customerEmail: 'e2e@example.com',
        customerPhone: '+15551112222',
        serviceId,
        bookingDate: '2020-01-01',
        bookingTime: '11:00',
      })
      .expect(400);
  });

  it('confirms then cancels the booking, then rejects completing it', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .send({ status: 'CONFIRMED' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .send({ status: 'COMPLETED' })
      .expect(400);
  });
});
