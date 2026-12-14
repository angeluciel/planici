import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtModule } from '@nestjs/jwt';
import { AuthModule } from '@modules/auth/auth.module.js';
import { TenantsModule } from '@modules/tenants/tenants.module.js';
import { AppointmentNotesCipher } from '@shared/crypto/appointment-notes.cipher.js';
import { deriveCursorKey } from '@shared/list/list-cursor.js';
import { AppointmentPresenter } from './application/present-appointment.js';
import { CreateAppointmentHandler } from './commands/create-appointment/create-appointment.handler.js';
import { CreateAppointmentHttpController } from './commands/create-appointment/create-appointment.http.controller.js';
import { DrizzleAppointmentRepository } from './infrastructure/persistence/appointment.drizzle.repository.js';
import { APPOINTMENT_CURSOR_KEY } from './ports/appointment-cursor-key.js';
import { APPOINTMENT_NOTES_CIPHER } from './ports/appointment-notes.cipher.js';
import { APPOINTMENT_REPOSITORY } from './ports/appointment.repository.js';
import { GetAppointmentHandler } from './queries/get-appointment/get-appointment.handler.js';
import { GetAppointmentHttpController } from './queries/get-appointment/get-appointment.http.controller.js';
import { ListAppointmentsHandler } from './queries/list-appointments/list-appointments.handler.js';
import { ListAppointmentsHttpController } from './queries/list-appointments/list-appointments.http.controller.js';

/** SPEC-0014: the `/v1/appointments` routes and the `appointments` table. */
@Module({
  imports: [CqrsModule, JwtModule.register({}), AuthModule, TenantsModule],
  controllers: [
    ListAppointmentsHttpController,
    CreateAppointmentHttpController,
    GetAppointmentHttpController,
  ],
  providers: [
    CreateAppointmentHandler,
    ListAppointmentsHandler,
    GetAppointmentHandler,
    AppointmentPresenter,
    {
      provide: APPOINTMENT_REPOSITORY,
      useClass: DrizzleAppointmentRepository,
    },
    {
      provide: APPOINTMENT_NOTES_CIPHER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new AppointmentNotesCipher(
          config.getOrThrow<string>('FIELD_VALUES_KEY'),
        ),
    },
    {
      provide: APPOINTMENT_CURSOR_KEY,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        deriveCursorKey(
          config.getOrThrow<string>('JWT_SECRET'),
          'planici:appointments-cursor:v1',
        ),
    },
  ],
})
export class AppointmentsModule {}
