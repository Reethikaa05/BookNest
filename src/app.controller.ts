import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('System')
@Controller()
export class AppController {
  @Get()
  @ApiOperation({ summary: 'API Root' })
  @ApiResponse({ status: 200, description: 'Welcome message and API status' })
  getSystemStatus() {
    return {
      message: 'Welcome to the EN2H Booking Platform API',
      version: '1.0',
      docs: '/api/docs',
      status: 'healthy',
    };
  }
}
